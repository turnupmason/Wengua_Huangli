// @vitest-environment jsdom
/**
 * 第三十批第 4 组：古书论日、古书论年、做七排期、出行看日子逐条走查后改的。资料全是虚构的。
 * 《四民月令》的原文对的是创始人交来的辑本（docs/sources/scripts/B020-四民月令/B020-build.py 逐条断言出自原段）。
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { DAY_MORE_TABLES, dayMore, jielingOf } from '../src/domain/dayMore';
import { YEAR_MORE_TABLES, yearMore } from '../src/domain/yearMore';
import { zhuangQi, zuoqi } from '../src/domain/zuoqi';
import { foldName, jieSay } from '../src/ui/dianji/Tools';
import ChuxingTool from '../src/ui/dianji/tools/ChuxingTool';

Element.prototype.scrollIntoView ??= () => {};
const tables = Object.fromEntries([...DAY_MORE_TABLES, ...YEAR_MORE_TABLES].map((f) => [f.split('/').pop()!, JSON.parse(readFileSync(`../../docs/${f}`, 'utf8'))]));
const yueling = (y: number, m: number, d: number) => Object.fromEntries(dayMore(y, m, d, tables).find((e) => e.book === '《四民月令》')!.lines.map((l) => [l.label, l.text]));

describe('古书论日：《四民月令》的原文不缺字、不成残片', () => {
  const items: { id: string; yuanwen: string; zhu: boolean; jie?: string }[] = tables['B020-yueling.json'].items;
  const of = (id: string) => items.find((x) => x.id === id)!.yuanwen;
  it('录文：原来断在校记处、丢了字的条目补全（对交付本）', () => {
    expect(of('B020-156')).toBe('立夏節後，蠶大食'); // 原「立夏節後，蠶」＋「食，可種生薑」，丢「大」
    expect(of('B020-157')).toBe('可種生薑');
    expect(of('B020-276')).toBe('可糶大小豆'); // 原「可糶大小」＋「豆。糴麥」
    expect(of('B020-277')).toBe('糴麥');
    expect(of('B020-352')).toBe('買白犬養之，以供祖禰'); // 原「買白犬養之」＋「祖禰」，丢「以供」
    expect(of('B020-348')).toMatch(/篇章，入小學$/);
    expect(of('B020-330')).toBe('以供冬至、臘、正、祖薦韭、卵之祠'); // 原以「敬，」起头、丢「之祠」
    expect(items).toHaveLength(381); // 条数、编号不变
    // 正文条不以标点起头
    for (const x of items.filter((i) => !i.zhu)) expect(x.yuanwen, x.id).not.toMatch(/^[，、。；]/);
  });
  it('页面：一句话不拆成两半，也不重复列', () => {
    const dong = yueling(2026, 12, 24); // 冬月
    expect(dong['畜牧']).toBe('买白犬养之，以供祖祢');
    expect(dong['祭祀']).not.toMatch(/祖祢$/); // 原来祭祀一行末尾多出孤零零的「祖祢」
    expect(dong['教育']).toBe('研水冻，命幼童读《孝经》、《论语》、篇章，入小学');
    const si = yueling(2027, 5, 10); // 四月
    expect(si['蚕织']).toMatch(/^立夏节后，蚕大食；/);
    expect(si['园圃']).toMatch(/^可种生薑（立夏节后）；/);
    expect(yueling(2027, 8, 6)['买卖']).toBe('可粜大小豆；籴麦'); // 七月
    expect(yueling(2027, 3, 12)['农耕']).toContain('可种稙禾、大豆、苴麻、胡麻'); // 二月：原书被小注隔开的一句接回去
    expect(yueling(2027, 3, 12)['酿造']).toBe('色变白，将落，可收为𨡭酱、䤅酱');
    expect(yueling(2027, 11, 3)['酿造']).toBe('上辛，命典馈渍麹；麹泽，酿冬酒。必躬亲絜敬，以供冬至、腊、正、祖荐韭、卵之祠'); // 十月
    // 腊月那句治病的话（去猪盍车骨……及腊时祠炙逢、烧饮，治刺入肉中，及树瓜田中四角，去䗣虫）是一句，不把半句列进祭祀、园圃
    const la = Object.values(yueling(2028, 1, 1)).join('｜');
    expect(la).not.toMatch(/及腊时祠炙逢|及树瓜田中四角/);
    expect(yueling(2028, 1, 1)['祭祀']).toMatch(/^□日，荐稻、雁（腊日）；/); // 辑本此处注「此有脱字」，句首补□，不像录漏了
  });
  it('全年十二个月：没有以标点起头的半句', () => {
    for (let m = 1; m <= 12; m++) for (const [k, v] of Object.entries(yueling(2027, m, 20))) for (const part of v.split('；')) expect(part, `${m}月 ${k}`).not.toMatch(/^[，、。]|^.{0,1}$/);
  });
});

describe('古书论日：时令一行、折叠标题', () => {
  it('数九、三伏说到第几天，不说「这天也是数九」；只按一部书算的注「一说」', () => {
    expect(jieSay('2026-12-24')).toEqual(['一九第 3 天', '满月']);
    const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    const fu = days.find((d) => jielingOf(d).some((x) => x.name === '三伏'))!;
    expect(jieSay(fu)[0]).toBe('初伏第 1 天');
    const mei = days.find((d) => jielingOf(d).some((x) => x.name === '入梅出梅'))!;
    expect(jieSay(mei).join()).toMatch(/^入梅（一说）/);
    for (const d of days) for (const s of jieSay(d)) expect(s, d).not.toMatch(/^(数九|三伏|入梅出梅)$/);
  });
  it('诗、原文、占辞的折叠不叫「推算依据」', () => {
    const e = (book: string, ...labels: string[]) => ({ book, title: '', plain: 'x', lines: labels.map((label) => ({ label, text: '' })) });
    expect(foldName(e('《四民月令》', '祭祀', '家礼'))).toBe('原文');
    expect(foldName(e('《开元占经》', '占辞'))).toBe('占辞');
    expect(foldName(e('《淮南子·天文训》', '原文', '岁星所在', '说明'))).toBe('原文和说明');
    expect(foldName(e('《太岁地母经》', '诗', '卜辞'))).toBe('诗和卜辞');
    expect(foldName(e('《董公选择日要览》', '月份', '建除'))).toBe('推算依据');
  });
});

describe('古书论年：《淮南子》白话', () => {
  it('丑年「早水」和寅年「岁早水晚旱」同一个译法', () => {
    const say = (y: number) => yearMore(y, tables).find((e) => e.book === '《淮南子·天文训》')!;
    expect(say(2021).plain).toContain('有小的战事，上半年多雨，蚕不出'); // 辛丑：歲有小兵，早水，蠶不出
    expect(say(2022).plain).toContain('上半年多雨、下半年干旱'); // 壬寅：歲早水晚旱
    expect(say(2021).lines.find((l) => l.label === '原文')!.text).toBe('赤奋若之岁：岁有小兵，早水，蚕不出，稻疾，菽不为，麦昌，民食一升。');
  });
});

describe('做七排期：日子逐天数过，撞七只点出来', () => {
  const on = (death: string) => Object.fromEntries(zuoqi(death).map((x) => [x.label, x.date]));
  it('过世当天算第一天：头七第 7 天、七七第 49 天、百日第 100 天', () => {
    expect(on('2026-12-22')).toMatchObject({ 头七: '2026-12-28', 二七: '2027-01-04', 七七: '2027-02-08', 百日: '2027-03-31', 周年: '2027-12-11', 三周年: '2029-12-18' });
    expect(on('2020-03-05')).toMatchObject({ 头七: '2020-03-11', 七七: '2020-04-22', 百日: '2020-06-12' });
  });
  it('闰月过世按同名平月；三十过世、那年那个月只有 29 天的取月底', () => {
    expect(on('2025-08-10')).toMatchObject({ 百日: '2025-11-17', 周年: '2026-07-30', 三周年: '2028-08-07' }); // 闰六月十七 → 六月十七
    const r = zuoqi('2026-11-08'); // 九月三十
    expect(r.slice(-2).map((x) => [x.date, x.note])).toEqual([['2027-10-28', '按农历过世那天算；那年农历九月只有 29 天，取月底'], ['2029-11-05', '按农历过世那天算；那年农历九月只有 29 天，取月底']]);
  });
  it('撞七：做七落在农历初七、十七、廿七的那几次', () => {
    expect(zhuangQi(zuoqi('2026-12-22')).map((x) => x.label)).toEqual(['二七']); // 1 月 4 日，冬月廿七
    expect(zhuangQi(zuoqi('2026-12-01')).map((x) => x.label)).toEqual(['五七']); // 1 月 4 日
    expect(zhuangQi(zuoqi('2026-12-24')).map((x) => x.date)).toEqual(['2027-02-03']); // 六七，腊月廿七
    const src = readFileSync('src/ui/dianji/Tools.tsx', 'utf8');
    expect(src).toContain('过世当天算第一天，头七是第七天，七七是第四十九天，百日是第一百天');
    expect(src).toContain('各地讲究不一样'); // 只点出来，不说好坏
    expect(src).not.toContain('把做七叫「做旬」'); // 《中华择吉》：做旬是七七之后每十天一次，不是做七的别名
  });
});

describe('出行看日子：和选日子同一句，往前也找，空标题补一句', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 10, 5));
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest(
        { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
        { supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
      );
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
  const go = async (d: string, t = '', f = '') => {
    const r = render(<ChuxingTool />);
    fireEvent.change(r.container.querySelector('input[type=date]')!, { target: { value: d } });
    if (t) fireEvent.change(r.container.querySelector('input[type=time]')!, { target: { value: t } });
    if (f) fireEvent.change(r.container.querySelector('select')!, { target: { value: f } });
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '看出行')!);
    await waitFor(() => expect(r.container.querySelector('.dj-ans-head')?.textContent).toMatch(/：出行(大凶|凶|平|次吉|上吉)/), { timeout: 8000 });
    return r;
  };
  it('出发日离今天不到 8 天，也往前找更好的一天（原来只往后找）', async () => {
    const r = await go('2026-12-27', '09:30', '东南');
    await waitFor(() => expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('12月27日：出行凶，能改就改到12月24日（平）或12月29日（平）'), { timeout: 8000 });
    // 巳时往东南：鹤神、太白、《碧玉经》都没有另说，小标题下面不留空
    const h4 = [...r.container.querySelectorAll('h4')].find((h) => h.textContent === '往东南去')!;
    expect(h4.nextElementSibling!.textContent).toBe('鹤神、太白这天都不在这一边，《碧玉经》也没说忌；巳时往这边，书上没有另外的说法。');
  }, 30000);
  it('好日子只有一两个时辰能用的，大字和选日子同一句「可以办，但只有…能用」', async () => {
    const r = await go('2027-02-05'); // 除夕，上吉
    expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('2月5日：出行上吉，可以办，但只有 5–7 点、19–21 点能用');
  }, 30000);
  it('白天没有能用的时辰的那天，和选日子同一句「照常走，照方便的钟点出门就行」', async () => {
    const r = await go('2027-01-05'); // 小寒 22:10 才交节
    expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('1月5日：出行平，照常走，照方便的钟点出门就行');
  }, 30000);
});
