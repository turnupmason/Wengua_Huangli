/**
 * 第三十批第 2 组（房子朝向配日子、大门与水路、安灶、修房动土、哪年哪月动工）：
 * 安灶年份按立春换、避开的日子带年份；水井不说「宜在西……不宜在正西」；动工逐月的原因不说错；
 * 房子朝向配日子和选日子同一句「某时也很好」、当天冲家里人摆在明面上、填了时刻也列要避开的时辰。
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { dayGz } from '../src/domain/ganzhi';
import { lichunYear } from '../src/domain/lichun';
import Tools from '../src/ui/dianji/Tools';
import { avoidFrom } from '../src/ui/dianji/tools/AnzaoTool';
import { JING_DUAN, JING_SHEN, ZHENG_WX, jingFang } from '../src/domain/anzao';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const TWO = { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' };
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const result = () => document.querySelector('.dj-result')!.textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2026-12-24T10:05');
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (cleanup(), vi.unstubAllGlobals(), vi.useRealTimers()));

it('立春当天起才换年', () => {
  expect([lichunYear('2027-01-10'), lichunYear('2027-02-03'), lichunYear('2027-02-04'), lichunYear('2026-12-24')]).toEqual([2026, 2026, 2027, 2026]);
});

describe('安灶方位', () => {
  it('一月还没到立春：年份默认上一年，灶口照上一年的，写明管到哪天', () => {
    at('2027-01-10T10:05');
    jia(TWO);
    render(<Tools id="anzao" />);
    expect((screen.getByLabelText(/^哪一年安灶/) as HTMLInputElement).value).toBe('2026'); // 原来填 2027，灶口说成朝南
    click('看灶位');
    const t = result();
    expect(t).toContain('2026年安灶：灶口朝西'); // 丙午年，午年灶口朝西
    expect(t).toContain('还没到立春（2月4日），眼下装灶还算2026年');
    expect(t).toContain('管到2027年2月3日；2月4日立春起朝南');
  });
  it('年底看：避开的日子跨到明年的带年份；冲食神的日子列往后的，不列已经过去的', () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = result();
    expect(t).toContain('2027年1月3日、1月15日'); // 原来只写「1月3日」
    // 女主人丙子年生，食神戊戌、冲甲辰：2026 年的甲辰日到 12 月 24 日都过了，立春前还有一个 1 月 25 日
    expect(dayGz('2027-01-25')).toBe('甲辰');
    expect(t).toContain('往后三次甲辰日：2027年1月25日、3月26日、5月25日');
  });
  it('明年的从立春列起；日课单里安灶定在立春前的，算上一年', () => {
    expect(avoidFrom('2027', '2026-12-22', '')).toBe('2027-02-04');
    expect(avoidFrom('2026', '2026-12-22', '2027-01-20')).toBe('2027-01-01');
    localStorage.setItem('huangli.pro.v1', JSON.stringify([{ choices: { anzao: { date: '2027-01-20' } } }]));
    jia(TWO);
    render(<Tools id="anzao" />);
    expect((screen.getByLabelText(/^哪一年安灶/) as HTMLInputElement).value).toBe('2026');
    expect(document.body.textContent).toContain('日课单里安灶定在 2027年1月20日，还没到立春，按 2026年看');
  });
  it('坐西的房子：水井不说「宜在西」又「不宜在正西」（书说兑方宜静），和别的朝向同一套写法', () => {
    jia({ birth: '1990-05-05', nvBirth: '1992-08-08', shan: '酉' });
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = result();
    expect(t).toContain('两条说法都合的是东南、东南偏南，其中东南偏南袁天罡断也说利。');
    expect(t).toContain('西偏南、西：按生旺方可以，同书袁天罡断说「穿井不宜兑方」，两说不一，另取。');
    expect(t).not.toContain('不宜打井'); // 兑方那句已经在上一行，不再说第二遍
    expect(t).toContain('井和灶不宜正对。');
  });
  it('坐北的房子：生旺方里袁天罡断点到的（申、子）不当推荐方位，单列一行带原话', () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = result();
    expect(t).toContain('两条说法都合的是西南、北偏西；北偏西书上另说「透泉深」（泉水在深处）。');
    expect(t).toContain('西南偏西：按生旺方可以，同书袁天罡断说「申酉先凶后吉」，两说不一，另取。');
    expect(t).toContain('北：按生旺方可以，同书袁天罡断说「子上出颠人」，两说不一，另取。');
    expect(t).toContain('书上还说西边（兑方）宜静，不宜打井；井和灶不宜正对。');
  });
});

describe('水井：「宜开生旺方」和袁天罡断两条合看（《象吉》卷七，D-0047）', () => {
  const duan: string = JSON.parse(readFileSync(path.resolve(__dirname, '../../../docs/sources/data/B050-q7-fangwei.json'), 'utf8'))['袁天罡穿井方'].duan;
  it('每句原话都在书里，照原文一字不差', () => {
    for (const [, q] of JING_DUAN) expect(duan.split('；')).toContain(q);
    expect(duan).toContain(`${JING_SHEN}透泉深`);
    // 说不好的那几句都收了：子、丑、午戌、未亥、申酉、乾、兑
    expect(JING_DUAN.filter(([, , good]) => !good).flatMap(([c]) => [...c]).sort().join('')).toBe([...'子丑午戌未亥庚酉辛申酉乾'].sort().join(''));
  });
  it('二十四个朝向逐个：两说都合的、被点掉的', () => {
    const row = (s: string) => { const j = jingFang(s); return `${j.ok.join('')}｜${j.split.map(([c]) => c).join('')}`; };
    const want: [string, string][] = [
      ['壬子癸亥丑艮辰未坤戌', '坤壬｜申子'], // 水山、土山（土随水）：生位坤申、旺位壬子
      ['寅甲卯乙巽', '甲卯｜乾亥'], // 木山：生位乾亥、旺位甲卯
      ['巳丙午丁', '艮寅丙｜午'], // 火山：生位艮寅、旺位丙午
      ['申庚酉辛乾', '巽巳｜庚酉'], // 金山：生位巽巳、旺位庚酉
    ];
    expect(want.flatMap(([ss]) => [...ss]).length).toBe(24);
    for (const [ss, r] of want) for (const s of ss) expect(`${s} ${row(s)}`).toBe(`${s} ${r}`);
  });
  it('没有哪个朝向被全点掉；点掉的每个字都有原话', () => {
    for (const s of Object.keys(ZHENG_WX)) {
      const j = jingFang(s);
      expect(j.ok.length).toBeGreaterThan(0);
      for (const [c, q] of j.split) expect(JING_DUAN.some(([cs, x, good]) => !good && cs.includes(c) && x === q)).toBe(true);
      for (const c of j.li) expect('寅卯辰巳').toContain(c);
    }
  });
});

describe('提示挂成这一栏的说明，不算进名字（读屏原来把整段提示当名字念）', () => {
  it.each(['anzao', 'donggong', 'xiufang', 'menshui'] as const)('%s：有提示的栏，名字只有那几个字', (id) => {
    jia(TWO);
    render(<Tools id={id} />);
    const hints = [...document.querySelectorAll<HTMLElement>('label small.alm-jia-small')].filter((x) => x.id);
    expect(hints.length).toBeGreaterThan(0);
    for (const h of hints) {
      expect(h.getAttribute('aria-hidden')).toBe('true');
      const ctl = [...h.closest('label')!.querySelectorAll('input, select, textarea')];
      expect(ctl.length).toBeGreaterThan(0);
      for (const c of ctl) expect((c.getAttribute('aria-describedby') ?? '').split(' ')).toContain(h.id);
    }
  });
  it('修房动土：下拉框的名字就是「要动工的方位」', () => {
    render(<Tools id="xiufang" />);
    expect(screen.getByRole('combobox', { name: '要动工的方位' })).toBeTruthy();
  });
});

describe('分享、复制的文字和页面同一句', () => {
  let copied = '';
  const orig = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  beforeEach(() => { copied = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { copied = t; } } }); });
  afterEach(() => { if (orig) Object.defineProperty(navigator, 'clipboard', orig); else Reflect.deleteProperty(navigator, 'clipboard'); });
  const copy = async () => { click('复制文字'); await waitFor(() => expect(copied).not.toBe('')); return copied.split('\n'); };
  const head = () => document.querySelector('.dj-ans-head')?.textContent ?? '';
  const clean = (x: string[]) => { for (const l of x) expect(l).not.toMatch(/[●◎○□]|yuxiaji|compat|底本|AI 录入|docs\/|详见|如下/); };

  it('房子朝向配日子：也带「酉时也很好」和当天冲谁', async () => {
    jia(TWO);
    render(<Tools id="zuoxiang" />);
    fireEvent.change(screen.getByLabelText(/要办的事/), { target: { value: 'banjia' } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: '2027-01-15' } });
    click('测算');
    await waitFor(() => expect(result()).toContain('好时辰'), { timeout: 30000 });
    const x = await copy();
    expect(x[0]).toBe('房子朝向配日子（问卦•黄历）');
    expect(head()).toContain(x[1].replace('2027年', '')); // 页面大字「1月15日：次吉，申时最好」
    expect(x).toContain('好时辰：申时（15–17 点，下午）；酉时（17–19 点，傍晚）也很好');
    expect(x).toContain('这天冲妻子（属鼠），当天留意即可');
    for (const l of x.slice(2, -2)) if (/^这天/.test(l) && !/办「/.test(l)) expect(result()).toContain(l); // 提醒和页面一字不差
    clean(x);
  }, 60000);
  it('安灶方位：灶口、宜放、避开的方位和日子；连着的日子并成一段', async () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const x = await copy();
    expect(x.slice(0, 3)).toEqual(['安灶方位（问卦•黄历）', '2026年安灶：灶口朝西', '大门朝南，灶口朝西管到2027年2月3日']);
    expect(head()).toContain(x[1]);
    const days = x.find((l) => l.startsWith('避开的日子：'))!;
    expect(days).toContain('2027年1月3日、1月15日、1月19日到23日、1月25日');
    expect(result()).toContain(days.slice(6)); // 页面那一行也是同一串
    expect(result()).toContain(x.find((l) => l.startsWith('灶宜放在：'))!.slice(5));
    clean(x);
  });
  it('修房动土方位：大字、三段各是什么、看的哪段时间、改到哪个月', async () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByRole('combobox', { name: '要动工的方位' }), { target: { value: '坎宫' } });
    click('看方位');
    const x = await copy();
    expect(x[1]).toBe(head());
    expect(x.slice(2, 5)).toEqual(['北偏西：有煞', '正北：不宜动', '北偏东：有煞']);
    expect(x).toContain('看的是2026年12月7日到2027年1月4日');
    expect(document.body.textContent!.replace(/\s/g, '')).toContain(x.find((l) => l.startsWith('改到'))!.replace(/\s/g, '')); // 「可以这样做」第一条，同一句
    clean(x);
  });
  it('大门与水路：别开门的方位和页面一样', async () => {
    jia(TWO);
    render(<Tools id="menshui" />);
    click('看方位');
    const x = await copy();
    expect(x.slice(0, 3)).toEqual(['大门与水路方位（问卦•黄历）', '大门朝南', '门和排水口别朝：东南、西南']);
    expect(head()).toContain('东南、西南：别开门');
    clean(x);
  });
  it('哪年哪月动工：图上大字放得下（不超过两行），整句和每年一句都在', async () => {
    jia(TWO);
    render(<Tools id="donggong" />);
    click('看年月');
    await waitFor(() => expect(result()).toContain('每个月为什么这样标'), { timeout: 30000 });
    const x = await copy();
    expect(x[1]).toBe('最好等2028年3月5日动工');
    expect(x[2]).toBe(head());
    expect(x.slice(4, 7)).toEqual(['2026年：整年不宜动工', '2027年：能动，但整年稍差', '2028年：没有整年的大忌']);
    for (const l of x.slice(4, 7)) expect(result()).toContain(l.slice(6)); // 年份行的同一句
    clean(x);
  }, 60000);
});

it('哪年哪月动工：整年逢岁破、三煞的不说成「日子本身多是凶日」；这句只在头一次说，也真的说', async () => {
  jia(TWO);
  render(<Tools id="donggong" />);
  click('看年月');
  await waitFor(() => expect(result()).toContain('每个月为什么这样标'), { timeout: 30000 });
  const t = result();
  const y = (a: string, b: string) => t.slice(t.indexOf(a), b ? t.indexOf(b) : undefined);
  // 2026 丙午年坐子山：岁破、三煞，逐月不再各写一行原因
  expect(y('2026年（丙午年）', '2027年（丁未年）')).toMatch(/整年：不宜动工，逢岁破.*三煞/);
  expect(y('2026年（丙午年）', '2027年（丁未年）')).not.toContain('逐日看');
  // 2027 丁未年整年稍差（年克山家）：日子是被整年那几样拉低的
  expect(y('2027年（丁未年）', '2028年（戊申年）')).toContain('整年那几样让每天都');
  // 2028 没有整年的忌：头一次说「日子本身多是凶日」，之后不重复
  expect(t.split('（日子本身多是凶日）').length).toBe(2);
}, 60000);

it('哪年哪月动工：这一年剩下的月份都不宜时，不接一句「不算大忌」', async () => {
  jia({ shan: '坤' });
  render(<Tools id="donggong" />);
  click('看年月');
  await waitFor(() => expect(result()).toContain('剩下的月份都不宜动工'), { timeout: 30000 });
  expect(result()).toMatch(/剩下的月份都不宜动工阴府太岁（[^）]+）；逐月看没有「平」以上的日子/);
}, 60000);

it('一月还没到立春：动工从上一年看起，眼下这个月在表里', () => {
  at('2027-01-10T10:05');
  jia(TWO);
  render(<Tools id="donggong" />);
  expect((screen.getByLabelText('从哪一年看起') as HTMLInputElement).value).toBe('2026');
});

describe('房子朝向配日子', () => {
  const run = async (ev: string, day: string, time = '') => {
    jia(TWO);
    render(<Tools id="zuoxiang" />);
    fireEvent.change(screen.getByLabelText(/要办的事/), { target: { value: ev } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: day } });
    if (time) fireEvent.change(screen.getByLabelText(/^时刻/), { target: { value: time } });
    click('测算');
    await waitFor(() => expect(result()).toContain('好时辰'), { timeout: 30000 });
    return result();
  };
  it('选日子说「酉时也很好」的，这里也说；当天冲妻子的提醒不只藏在展开里', async () => {
    const t = await run('banjia', '2027-01-15');
    const top = t.slice(0, t.indexOf('可以这样用'));
    expect(top).toContain('申时（15–17 点，下午）');
    expect(top).toContain('酉时（17–19 点，傍晚）也很好');
    expect(top).toContain('这天冲妻子（属鼠），当天留意即可');
  }, 60000);
  it('填了时刻，也列出要避开的是哪几个时辰', async () => {
    const t = await run('banjia', '2027-01-15', '09:30');
    expect(t).toContain('你填的时辰');
    expect(t).toMatch(/另有 5 个时辰要避开，原因见下面逐项/);
    expect(t).toMatch(/避开：辰时（7–9 点，早上），和丈夫（属狗）的生肖相冲/);
  }, 60000);
});

describe('修房动土方位、大门与水路', () => {
  it('没有白话解释的凶神也点名，不只说「这里有 1 个凶神」', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '1901' } });
    fireEvent.change(screen.getByRole('combobox', { name: /^要动工的方位/ }), { target: { value: '午' } });
    click('看方位');
    expect(result()).toContain('这里有金神（凶神）'); // 辛丑年金神在寅卯午未子丑
    expect(result()).not.toMatch(/这里有 \d+ 个凶神/);
  });
  it('只有一个方向要留意时，说「这一方」', () => {
    jia({ shan: '乙' });
    render(<Tools id="menshui" />);
    click('看方位');
    expect(result()).toContain('留意东这一方有没有路、河直冲过来');
    expect(result()).toContain('别朝西北排出去。');
  });
});
