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
import { drafts } from '../src/ui/dianji/toolKit';
import { TOOLS } from '../src/ui/dianji/DianjiView';
import { avoidFrom } from '../src/ui/dianji/tools/AnzaoTool';
import { JING_DUAN, JING_SHEN, ZHENG_WX, jingFang } from '../src/domain/anzao';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const TWO = { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' };
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const result = () => document.querySelector('.dj-result')!.textContent ?? '';
/** 一段展开（按标题找）里的字。 */
const fold = (title: string) => [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent === title)?.textContent ?? '';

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
    expect(document.body.textContent).toContain('日课单里安灶定在2027年1月20日，还没到立春，按2026年看');
  });
  it('坐西的房子：水井不说「宜在西」又「不宜在正西」（书说兑方宜静），和别的朝向同一套写法', () => {
    jia({ birth: '1990-05-05', nvBirth: '1992-08-08', shan: '酉' });
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = fold('厕所、储物间、水井放哪（老说法）');
    expect(t).toContain('两条说法都合的是东南、东南偏南，其中东南偏南袁天罡断也说利。');
    expect(t).toContain('西偏南、西：按生旺方可以，但《剋择讲义》里的袁天罡断说这几方不利，还是别选。');
    expect(t).not.toMatch(/不宜打井|兑方/); // 西边已经在上一行说了不取，不再说第二遍；原话不在这一段
    expect(t).toContain('井和灶不宜正对。');
    expect(fold('水井不取的方位，古书怎么说')).toContain('西偏南、西：「穿井不宜兑方」');
  });
  it('坐北的房子：生旺方里袁天罡断点到的（申、子）不当推荐方位；主行只说白话，原话（「子上出颠人」）收在「书里怎么说」', () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = fold('厕所、储物间、水井放哪（老说法）');
    expect(t).toContain('两条说法都合的是西南、北偏西；北偏西书上另说「透泉深」（泉水在深处）。');
    expect(t).toContain('西南偏西、北：按生旺方可以，但《剋择讲义》里的袁天罡断说这几方不利，还是别选。');
    expect(t).toContain('书上还说西边（兑方）宜静，不宜打井；井和灶不宜正对。');
    for (const [, q] of JING_DUAN) if (!/利$/.test(q)) expect(t).not.toContain(q); // 说不好的原话一句都不在主行
    const book = fold('水井不取的方位，古书怎么说');
    expect(book).toContain('西南偏西：「申酉先凶后吉」');
    expect(book).toContain('北：「子上出颠人」');
  });
});

describe('水井：「宜开生旺方」和袁天罡断两条合看（《剋择讲义》第七期，D-0047）', () => {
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
  it.each(['anzao', 'xiufang', 'menshui'] as const)('%s：有提示的栏，名字只有那几个字', (id) => {
    jia(TWO);
    render(<Tools id={id} />);
    const hints = [...document.querySelectorAll<HTMLElement>('label small.alm-jia-small')].filter((x) => x.id && x.textContent!.trim());
    expect(hints.length).toBeGreaterThan(0);
    for (const h of hints) {
      expect(h.getAttribute('aria-hidden')).toBe('true');
      const ctl = [...h.closest('label')!.querySelectorAll('input, select, textarea')];
      expect(ctl.length).toBeGreaterThan(0);
      for (const c of ctl) expect((c.getAttribute('aria-describedby') ?? '').split(' ')).toContain(h.id);
    }
  });
  it.each([['xiaoliuren', /^即/]] as const)('%s：框下那行（「即 10:05（巳时）」、属相）也不算进名字', (id, re) => {
    jia(TWO);
    render(<Tools id={id} />);
    const notes = [...document.querySelectorAll<HTMLElement>('label small.alm-zhdate')].filter((x) => re.test(x.textContent ?? ''));
    expect(notes.length).toBeGreaterThan(0);
    for (const h of notes) {
      expect(h.getAttribute('aria-hidden')).toBe('true');
      for (const c of h.closest('label')!.querySelectorAll('input, select, textarea')) expect((c.getAttribute('aria-describedby') ?? '').split(' ')).toContain(h.id);
    }
  });
  it('生日栏（公历、农历）：说明和属相也不算进名字，挂成说明', () => {
    jia(TWO);
    render(<Tools id="donggong" />);
    const box = screen.getByLabelText('当家人的生日（选填）'), ids = box.getAttribute('aria-describedby')!.split(' ');
    expect(ids.map((i) => document.getElementById(i)!.textContent)).toEqual([expect.stringMatching(/^属/)] /* 发什么给服务器那句挪到按钮底下，各样推算一个位置 */);
  });
  it('修房动土：九宫格、下拉框的名字就是「要动工的方位」', () => {
    render(<Tools id="xiufang" />);
    expect(screen.getByRole('group', { name: '要动工的方位' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: /^要动工的方位/ })).toBeTruthy();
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
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: '2027-05-15' } }); // 1.43.0 换例：1 月 15 日成了凶，换同冲妻子的 5 月 15 日（甲午）
    click('看结果');
    await waitFor(() => expect(result()).toContain('好时辰'), { timeout: 30000 });
    const x = await copy();
    expect(x[0]).toBe('房子朝向配日子（问卦•黄历）');
    expect(x[1]).toBe('2027年5月15日搬家入宅：次吉'); // 发到群里的先说哪天办什么事（第三十三批第 11 组第二轮），等级和页面大字同一个
    expect(head()).toContain('5月15日：次吉');
    expect(x).toContain('好时辰：未时（13–15 点）、申时（15–17 点）；酉时（17–19 点）也很好'); // 图上一条最多两行（D-0047 第 53 条）：钟点留着，「下午」「傍晚」省掉
    expect(result()).toContain('申时（15–17 点，下午）'); // 页面上照旧
    expect(x).toContain('这天冲妻子（属鼠），当天留意即可');
    for (const l of x.slice(2, -2)) if (/^这天/.test(l) && !/办「/.test(l)) expect(result()).toContain(l); // 提醒和页面一字不差
    clean(x);
  }, 60000);
  it('房子朝向配日子：不宜的，发出去先说哪天办什么事，下面给哪天好（第三十三批第 11 组第二轮）', async () => {
    jia(TWO);
    render(<Tools id="zuoxiang" />);
    fireEvent.change(screen.getByLabelText(/要办的事/), { target: { value: 'dongtu' } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: '2027-01-15' } });
    click('看结果');
    await waitFor(() => expect(result()).toContain('人和房子合不合'), { timeout: 30000 });
    const x = await copy(), bad = /凶/.test(head());
    expect(x[1]).toMatch(bad ? /^(2027年)?1月15日破土动工：不宜$/ : /^(2027年)?1月15日破土动工：/);
    if (bad) expect(x[2]).toMatch(/^(这几天可以：|最近(能办的一天|的好日子)：).*\d日（(上吉|次吉|平)）/);
    expect(x.join()).not.toMatch(/大凶|没填生日/);
  }, 60000);
  it('小六壬：问哪天、选哪个的，发出去不带「起课答不了」', async () => {
    for (const q of ['哪天搬家好', '选哪个好']) {
      render(<Tools id="xiaoliuren" />); copied = '';
      fireEvent.change(screen.getByLabelText(/^想问什么（选填）/), { target: { value: q } });
      click('起一课');
      await waitFor(() => expect(result()).toMatch(/没认出问的|(一|起)课答不了/), { timeout: 30000 });
      const x = await copy();
      expect(x.join()).toContain(`问：${q}`); expect(x.join()).not.toMatch(/没认出|再问|答不了/); expect(x.join()).toMatch(/12月24日（农历冬月十六），.时起/);
      cleanup();
    }
  }, 60000);
  it('安灶方位：灶口、宜放、避开的方位和日子；连着的日子并成一段', async () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const x = await copy();
    expect(x.slice(0, 3)).toEqual(['安灶方位（问卦•黄历）', '2026年安灶：灶口朝西', '大门朝南，灶口朝西管到2027年2月3日']);
    expect(head()).toContain(x[1]);
    const days = x.find((l) => l.startsWith('避开的日子：'))!;
    expect(days).toBe('避开的日子：2027年1月3日、1月15日、1月19日到23日等 11 天'); // 图上一条最多两行（D-0047 第 53 条）：只列头三段，说明一共几天
    expect(result()).toContain('2027年1月3日、1月15日、1月19日到23日、1月25日、1月27日、2月8日、2月20日'); // 页面上是全的，头三段同一串
    expect(result()).toContain(x.find((l) => l.startsWith('灶宜放在：'))!.slice(5));
    clean(x);
  });
  it('修房动土方位：大字、三段各是什么、看的哪段时间、改到哪个月', async () => {
    render(<Tools id="xiufang" />);
    fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelectorAll('button')[0]); // 北
    click('看方位');
    const x = await copy();
    expect(x[1]).toBe(head());
    expect(x.slice(2, 5)).toEqual(['北偏西：少动', '正北：别动', '北偏东：少动']);
    expect(x).toContain('看的是2026年2月4日到2027年2月3日');
    expect(document.body.textContent!.replace(/\s/g, '')).toContain(x.find((l) => /动，就没有这些忌/.test(l))!.replace(/\s/g, '')); // 「可以这样做」第一条，同一句
    clean(x);
  });
  it('分享的几句话最多五条（D-0047 第 53 条）：修房动土选了一整方、屋后，十二个月挨个看', async () => {
    jia(TWO); // 屋后动工要看房子坐向
    for (const m of ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']) {
      copied = '';
      render(<Tools id="xiufang" />);
      fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '2027' } });
      fireEvent.change(screen.getByLabelText(/^哪个月（选填）/), { target: { value: m } });
      fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelectorAll('button')[0]); // 北
      fireEvent.change(screen.getByLabelText(/^动工的地方在房子前半边还是后半边（选填）/), { target: { value: '后' } });
      click('看方位');
      const lines = (await copy()).slice(2, -2);
      expect(lines.length, `${m || '全年'}：${lines.join('｜')}`).toBeLessThanOrEqual(5);
      expect(lines.some((l) => l.startsWith('在屋后动：'))).toBe(true);
      if (lines[0].includes('；')) expect(lines[0]).toMatch(/^北偏西：.+；正北：.+；北偏东：.+$/); // 三段、屋后、改到哪个月都有时三段并成一条（试过 4 种坐向 × 屋前屋后 × 8 方都没碰到，留作保底）
      cleanup();
    }
    drafts.delete('xiufang'); // 表单没提交的字记在内存里，别带到后面的测试
  }, 60000);
  it('大门与水路：别开门的方位和页面一样', async () => {
    jia(TWO);
    render(<Tools id="menshui" />);
    click('看方位');
    const x = await copy();
    // 图上大字是结论（页面头一句的前半），不是题目；「大门朝南」放到下一条，和别朝哪边并成一条（填了兼向、来龙也不超过五条）
    expect(x.slice(0, 3)).toEqual(['大门与水路方位（问卦•黄历）', '东南、西南：别开门', '说的是大门朝南的房子，排水口也别朝这边']);
    expect(head().startsWith(x[1])).toBe(true);
    clean(x);
  });
  it('哪年哪月动工：图上大字放得下（不超过两行），整句和每年一句都在', async () => {
    jia(TWO);
    render(<Tools id="donggong" />);
    click('看年月');
    await waitFor(() => expect(result()).toContain('每个月为什么这样标'), { timeout: 30000 });
    const x = await copy();
    expect(x[1]).toBe('最好等到：2028年5月3日'); // 1.43.0：3 月 5 日「人和」不再算一票，两宜两忌成了凶，最好的换成 5 月 3 日； 图上在冒号后折行，日期、「动工」都不拆
    expect(head()).toContain(x[1].replace('：', '')); // 大字是页面头一句里的那个判断
    expect(x[2]).toMatch(/^最近只有2027年6月3日能动工起房（稍差）；最好等2028年5月3日/); // 整句留给发出去的，页面大字只留最好的一个日子
    expect(x[3]).toBe('说的是起房（盖整栋、翻建），大门朝南'); // 图上一行放 21 个字：朝向最长的「大门朝东南偏东」也是一行，不再断成「大｜门朝南」
    expect('说的是起房（盖整栋、翻建），大门朝东南偏东'.length).toBeLessThanOrEqual(21);
    expect(x.slice(4, 7)).toEqual(['2026年：整年不宜动工', '2027年：能动，但整年稍差', '2028年：没有整年的大忌']);
    for (const l of x.slice(4, 7)) expect(result()).toContain(l.slice(6)); // 年份行的同一句
    clean(x);
  }, 60000);
  it('哪年哪月动工：有能动工的日子时，图上大字就是页面头一句（只少「起房」两个字），写成「……：日期」好在冒号后折行', async () => {
    jia({ birth: '1975-08-08', nvBirth: '1978-01-20', shan: '卯' });
    render(<Tools id="donggong" />);
    click('看年月');
    await waitFor(() => expect(result()).toContain('每个月为什么这样标'), { timeout: 30000 });
    const x = await copy();
    expect(x[1]).toBe('最近能动工：2026年12月27日');
    expect(head().replace('起房', '')).toBe(x[1]);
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
  expect(y('2027年（丁未年）', '2028年（戊申年）')).toContain('整年犯的那几条，让每天都差一些');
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
    click('看结果');
    await waitFor(() => expect(result()).toContain('好时辰'), { timeout: 30000 });
    return result();
  };
  it('选日子说「酉时也很好」的，这里也说；当天冲妻子的提醒不只藏在展开里', async () => {
    const t = await run('banjia', '2027-05-15'); // 1.43.0 换例：1 月 15 日成了凶
    const top = t.slice(0, t.indexOf('可以这样用'));
    expect(top).toContain('申时（15–17 点，下午）');
    expect(top).toContain('酉时（17–19 点，傍晚）也很好');
    expect(top).toContain('这天冲妻子（属鼠），当天留意即可');
  }, 60000);
  it('填了时刻，也列出要避开的是哪几个时辰', async () => {
    const t = await run('banjia', '2027-05-15', '09:30'); // 1.43.0 换例：1 月 15 日成了凶
    expect(t).toContain('你填的时辰');
    expect(t).toMatch(/另有 4 个时辰要避开，看是哪几个、为什么/);
    expect(t).toMatch(/避开：辰时（7–9 点，早上），和丈夫（属狗）的生肖相冲/);
  }, 60000);
});

describe('修房动土方位、大门与水路', () => {
  it('只碰上一个凶神也点名、带一句白话，不只说「这里有 1 个凶神」', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '1901' } });
    fireEvent.change(screen.getByRole('combobox', { name: /^要动工的方位/ }), { target: { value: '午' } });
    click('看方位');
    expect(result()).toContain('这里有金神（老书说管刀兵）'); // 辛丑年金神在寅卯午未子丑
    expect(result()).not.toMatch(/这里有 \d+ 个凶神/);
  });
  it('名字字面吓人的（「这里有大祸」）主行不点名、不说「主官司是非」，原名在「这一方为什么这样说」里照录', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText(/^哪个月（选填）/), { target: { value: '11' } }); // 栏名过了 tidy()，测试环境算名字时会在小块之间多出空格，按栏里的字找
    fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelectorAll('button')[0]); // 北
    click('看方位');
    const main = document.querySelector('.dj-result')!.cloneNode(true) as HTMLElement;
    main.querySelectorAll('details').forEach((d) => d.remove());
    expect(main.textContent).toContain('北偏东少动这里有飞天官符等 2 个凶神'); // 丙午年冬月癸方：大祸、飞天官符
    expect(main.textContent).not.toMatch(/大祸|灾煞|岁刑|官司|冲小孩/);
    expect(fold('这一方为什么这样说')).toContain('大祸');
  });
  it('《永宁通书》两处和别的书对不上的：留着，旁边写明，不当正解', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '2028' } }); // 戊申年
    fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelectorAll('button')[0]); // 北
    click('看方位');
    const t = fold('各书说法不一样的地方');
    expect(t).toMatch(/《永宁通书》：破败五鬼在[^。]+。(这一条和你要动的方位有关。)?这一行和别的几部书都不同；别的书说的那一组，这部书列在「隐伏血刃」名下。/);
    expect(t).toMatch(/《永宁通书》：巡山罗睺在[^。]+。(这一条和你要动的方位有关。)?这一格《鳌头通书》《永吉通书》都作「辛」，《永宁通书》印作「申」，照录，不作准。/);
    expect(t).toMatch(/《鳌头通书》《永吉通书》：巡山罗睺在/); // 那两部的「辛」照常列
  });
  it('只有一个方向要留意时，说「东边」（原「留意东这一方」，iPhone 标-27）', () => {
    jia({ shan: '乙' });
    render(<Tools id="menshui" />);
    click('看方位');
    expect(result()).toContain('留意东边有没有路或河直冲');
    expect(result()).toContain('西北：别开门');
  });
});

describe('正文里点了名的书都在这一样的页脚书目里；转引的当场写明「《×》引《×》」（D-0047 第 45 条）', () => {
  const src = (f: string) => readFileSync(path.resolve(__dirname, '..', f), 'utf8');
  const CODE: Record<string, string> = {
    zuoxiang: src('src/ui/dianji/tools/ZuoxiangTool.tsx') + src('src/ui/dianji/tools/zuoxiangWords.ts'),
    menshui: src('src/ui/dianji/tools/MenshuiTool.tsx') + src('src/domain/menshui.ts'),
    anzao: src('src/ui/dianji/tools/AnzaoTool.tsx') + src('src/domain/anzao.ts'),
    xiufang: src('src/ui/dianji/tools/XiufangTool.tsx') + src('src/domain/xiufang.ts') + src('src/domain/xiufangData.ts'),
    donggong: src('src/ui/dianji/tools/DonggongTool.tsx') + src('server/donggong.ts'),
  };
  /** 页面上的书名 → 页脚书名里找哪几个字。页脚这五部用全称（《钦定协纪辨方书》）还是简称（《协纪辨方书》《协纪》）都认。 */
  const ALIAS: Record<string, string> = { 地理铅弹子: '铅弹子', 协纪辨方书: '协纪', 星历考原: '考原', 永吉通书: '永吉', 选择求真: '求真', 鳌头通书: '鳌头' };
  it.each(Object.keys(CODE))('%s', (id) => {
    const books = TOOLS.find((t) => t.id === id)!.books.join('');
    // 注释里的书名不算（那是写给改代码的人看的）
    const code = CODE[id].replace(/\{?\/\*[\s\S]*?\*\/\}?/g, '').replace(/(^|\s)\/\/.*$/gm, '');
    const named = [...code.matchAll(/(.?)《([^《》[]{1,14})》/g)];
    if (id !== 'zuoxiang') expect(named.length).toBeGreaterThan(0); // 第四十轮起出处只在页底写一处，房子朝向的正文里不再点书名
    for (const [, before, name] of named) {
      const listed = books.includes(ALIAS[name] ?? name);
      expect(listed || before === '引', `${id}：正文点了《${name}》，页脚书目里没有，也没写转引自哪本`).toBe(true);
    }
  });
  it('修房动土：《选择宗镜》是《协纪辨方书》引的，页面这样写；大门与水路：「黄泉之说不可全信」出《地理铅弹子》（书页 19），不是《地理正宗》', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '2026' } });
    fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelectorAll('button')[4]); // 南 // 丙午年太岁在南
    click('看方位');
    const t = fold('各书说法不一样的地方');
    expect(t).toContain('太岁：《协纪辨方书》引《选择宗镜》说太岁方带戊己、打头火、金神时必不可修');
    expect(t.match(/《选择宗镜》/g)!.length).toBe(t.match(/《协纪辨方书》引《选择宗镜》/g)!.length);
    // 第四十轮：出处只写在页底一处（书名点得开），结果里不再另写一行
    expect(result()).not.toContain('出处：');
    for (const b of ['《协纪辨方书》', '《永宁通书》', '《鳌头通书》', '《选择求真》', '《永吉通书》']) expect(TOOLS.find((t) => t.id === 'xiufang')!.books.join('')).toContain(b);
    cleanup();
    jia(TWO);
    render(<Tools id="menshui" />);
    click('看方位');
    expect(result()).toContain('《铅弹子》另一处说，黄泉之说不可全信。'); // 推算页上这本书只用登记的简称或全名（round37-5），和页脚书目同一个叫法
    expect(result()).not.toContain('地理正宗');
  });
});

// 表单的 label 是一格一格往下排的（grid）：带括号的栏名要过 tidy()，折到行首的开括号才顶得到左边线（D-0046 第七节）；
// tidy 出来的是几小块，得包成一块，不然每小块各占一行（320 宽「哪个月（选填）」「日期（公历）」）
describe('五样表单：栏名里的括号不手写', () => {
  const OPEN = /[（「《]/;
  it.each([['zuoxiang', 2], ['menshui', 2], ['anzao', 1], ['xiufang', 2]] as const)('%s', (id, least) => {
    jia(TWO);
    render(<Tools id={id} />);
    let n = 0;
    for (const lab of document.querySelectorAll('label')) {
      const own = [...lab.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('');
      expect(OPEN.test(own), `${id}：「${own}」的括号是手写的，没过 tidy()`).toBe(false);
      expect([...lab.children].filter((c) => /^(pq-|zw|alm-nw)/.test(c.className)).length, `${id}：「${lab.textContent!.slice(0, 12)}」tidy 出来的几块没包成一块`).toBe(0);
      const name = lab.querySelector(':scope > span:first-child:not([class]), :scope > .tw');
      if (name && OPEN.test(name.textContent!)) { n++; expect(name.querySelector('.pq-l, .alm-nw'), `${id}：「${name.textContent}」没过 tidy()`).not.toBeNull(); }
    }
    expect(n).toBeGreaterThanOrEqual(least);
  });
});
