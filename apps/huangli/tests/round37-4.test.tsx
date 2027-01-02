// @vitest-environment jsdom
/**
 * 第三十批第 4 组：古书论日、古书论年、做七排期、出行看日子逐条走查后改的。资料全是虚构的。
 * 《四民月令》的原文对的是创始人交来的辑本（docs/sources/scripts/B020-四民月令/B020-build.py 逐条断言出自原段）。
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { Solar } from 'lunar-javascript';
import { BOOK_DAY_TABLES, bookDay } from '../src/domain/bookDay';
import { DAY_MORE_TABLES, dayMore, jielingOf } from '../src/domain/dayMore';
import { YEAR_MORE_TABLES, yearMore } from '../src/domain/yearMore';
import { zhuangQi, zuoqi } from '../src/domain/zuoqi';
import Tools, { foldName, jieSay } from '../src/ui/dianji/Tools';
import { shareCard } from '../src/ui/dianji/toolShare';
import ChuxingTool from '../src/ui/dianji/tools/ChuxingTool';
import { toolsSrc } from './toolsSrc';

vi.mock('../src/ui/dianji/toolShare', async (orig) => ({ ...(await orig<typeof import('../src/ui/dianji/toolShare')>()), shareCard: vi.fn(async () => '') }));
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
    expect(si['园圃']).toMatch(/^可种生姜（立夏节后）；/);
    expect(yueling(2027, 8, 6)['买卖']).toBe('可粜大小豆；籴麦'); // 七月
    expect(yueling(2027, 3, 12)['农耕']).toContain('可种稙禾、大豆、苴麻、胡麻'); // 二月：原书被小注隔开的一句接回去
    expect(yueling(2027, 3, 12)['酿造']).toBe('色变白，将落，可收为𨡭酱、䤅酱');
    expect(yueling(2027, 11, 3)['酿造']).toBe('上辛，命典馈渍麹；麹泽，酿冬酒。必躬亲絜敬，以供冬至、腊、正、祖荐韭、卵之祠'); // 十月
    // 腊月那句治病的话（去猪盍车骨……及腊时祠炙逢、烧饮，治刺入肉中，及树瓜田中四角，去䗣虫）是一句，不把半句列进祭祀、园圃
    const la = Object.values(yueling(2028, 1, 1)).join('｜');
    expect(la).not.toMatch(/及腊时祠炙逢|及树瓜田中四角/);
    expect(yueling(2028, 1, 1)['祭祀']).toMatch(/^（原书缺字）日，荐稻、雁（腊日）；/); // 辑本此处注「此有脱字」，句首补□，不像录漏了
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
  it('日子页不摆不雅的字、缺字写明白；撞七在那一行标出来', () => {
    expect(toolsSrc()).toContain("'，撞七'");
    const T = Object.fromEntries([...BOOK_DAY_TABLES, ...DAY_MORE_TABLES].map((p) => [p.replace(/^.*\//, ''), JSON.parse(readFileSync(`../../docs/${p}`, 'utf8'))]));
    for (let d = Date.UTC(2026, 11, 10); d < Date.UTC(2027, 1, 20); d += 864e5) {
      const x = new Date(d), a = [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()] as const, es = [...bookDay(...a, T), ...dayMore(...a, T)];
      expect(es.map((e) => e.title + e.plain).join(''), x.toISOString()).not.toMatch(/人神在阴|阴部|屁股|凶狠/); expect(JSON.stringify(es).match(/.{30}[□▢].{10}/)?.[0]).toBeUndefined();
    }
  });
  it('撞七：做七落在农历初七、十七、廿七的那几次', () => {
    expect(zhuangQi(zuoqi('2026-12-22')).map((x) => x.label)).toEqual(['二七']); // 1 月 4 日，冬月廿七
    expect(zhuangQi(zuoqi('2026-12-01')).map((x) => x.label)).toEqual(['五七']); // 1 月 4 日
    expect(zhuangQi(zuoqi('2026-12-24')).map((x) => x.date)).toEqual(['2027-02-03']); // 六七，腊月廿七
    const src = toolsSrc();
    expect(src).toContain('过世当天算第一天，头七是第七天，七七是第四十九天，百日是第一百天');
    // 只点出哪一次碰上、不说好坏；说清它是民间的说法（D-0047）
    expect(src).toContain('有的地方叫「撞七」。这是民间的说法，书上没有，各地讲究还相反，照家里长辈的做法。');
    // 夜里十一点以后过世算哪天：没有书证，照实说，告诉人怎么办（D-0047）
    expect(src).toContain('日子按你填的那一天算。夜里十一点以后过世的，有的地方算第二天；照家里长辈或请的师傅的算法，差一天的把日期改成第二天再排一遍。');
    expect(src).not.toContain('把做七叫「做旬」'); // 《中华择吉》：做旬是七七之后每十天一次，不是做七的别名
  });
});

describe('古书论日、论年：结果页的小处', () => {
  const src = toolsSrc();
  it('分享出去的各条都不带句号（原来只有「老书里《董公》说大吉。」带）', () => {
    expect(src).toContain("booksSay.replace(/。$/, '')");
  });
});

describe('做七排期：发出去的图和字', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('图上每一条放得下一行：「按农历过世那天算」单说一次，取月底的各占一行；复制的字带官网地址', async () => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 10, 5));
    const copied: string[] = [];
    vi.stubGlobal('navigator', { ...navigator, userAgent: navigator.userAgent, clipboard: { writeText: async (s: string) => { copied.push(s); } } });
    const r = render(<Tools id="zuoqi" />);
    fireEvent.change(r.container.querySelector('input[type=date]')!, { target: { value: '2026-11-08' } }); // 九月三十
    const press = (name: string) => fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === name)!);
    press('排日期');
    press('分享图片');
    const card = vi.mocked(shareCard).mock.calls.at(-1)![0];
    expect(card.lines.slice(-5)).toEqual(['周年：2027年10月28日 周四（九月廿九）', '三周年：2029年11月5日 周一（九月廿九）', '周年、三周年按农历过世那天算', '周年那年农历九月只有 29 天，取月底', '三周年那年农历九月只有 29 天，取月底']);
    expect(card.lines).toHaveLength(13);
    expect(card.sub).toBe('农历九月三十，过世当天算第一天');
    press('复制文字');
    await waitFor(() => expect(copied).toHaveLength(1));
    const words = copied[0].split('\n');
    expect(words[0]).toBe('做七排期（问卦•黄历）');
    expect(words[1]).toBe('过世的日子：2026年11月8日（农历九月三十）');
    expect(words[2]).toBe('头七：2026年11月14日 周六（农历十月初六）');
    expect(words.at(-3)).toBe('三周年：2029年11月5日 周一（农历九月廿九），按农历过世那天算；那年农历九月只有 29 天，取月底');
    expect(words.at(-2)).toBe('过世当天算第一天，各地算法不同，请按家乡习惯');
    expect(words.at(-1)).toBe(`${location.origin}${location.pathname}#/tuisuan/zuoqi`); // 网页上是本站；App 里 shareBase 换成官网
    expect(toolsSrc()).toContain('`${shareBase()}#/tuisuan/zuoqi`');
  });
});

describe('出行看日子：和选日子同一句，往前也找，空标题补一句', () => {
  let net = true;
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 10, 5));
    vi.stubGlobal('scrollTo', vi.fn());
    net = true;
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      if (!net) throw new TypeError('Failed to fetch');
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
  const go = async (d: string, t = '', f = '', re = /：出行(大凶|凶|平|次吉|上吉)/) => {
    const r = render(<ChuxingTool />);
    fireEvent.change(r.container.querySelector('input[type=date]')!, { target: { value: d } });
    fireEvent.change(r.container.querySelector('input[type=time]')!, { target: { value: t } }); // 前一条填的还记着，空的也要清
    fireEvent.change(r.container.querySelector('select')!, { target: { value: f } });
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '看出行')!);
    await waitFor(() => expect(r.container.querySelector('.dj-ans-head')?.textContent).toMatch(re), { timeout: 8000 });
    return r;
  };
  const head = (r: ReturnType<typeof render>) => r.container.querySelector('.dj-ans-head')!.textContent!;
  it('八个方向的「不宜」和安灶、修房的「不宜」一个样子：红底', async () => {
    const bad = [...(await go('2026-12-24')).container.querySelectorAll('[role=cell] .dj-t2')].filter((x) => x.textContent === '不宜');
    expect(bad.length).toBeGreaterThan(0); for (const b of bad) expect(b.className).toContain('is-xiong');
  });
  /** 结论卡里提到的日子（出发那天除外）都不早于今天。 */
  const noPast = (r: ReturnType<typeof render>, dep: string, today: string) => {
    const ds = [...r.container.querySelector('.dj-ans')!.textContent!.matchAll(/(\d+)月(\d+)日/g)].map((m) => `${Number(m[1]) >= 6 ? 2026 : 2027}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`).filter((d) => d !== dep);
    for (const d of ds) expect(d >= today, `推了已经过去的 ${d}`).toBe(true);
    return ds;
  };
  it('出发日就是今天：只往后推，不推已经过去的日子', async () => {
    vi.setSystemTime(new Date(2026, 11, 25, 10, 5));
    const r = await go('2026-12-25'); // 大凶；前一天 12-24 是平，已经过去
    await waitFor(() => expect(head(r)).toMatch(/^12月25日：出行大凶，能改就改到/), { timeout: 8000 });
    expect(noPast(r, '2026-12-25', '2026-12-25').length).toBeGreaterThan(0);
    expect(head(r)).not.toContain('12月24日');
  }, 30000);
  it('出发日是明天：不叫人改到今天，来不及（iPhone 实拍 App-8）', async () => {
    const r = await go('2026-12-25'); // 今天 12-24 是平
    await waitFor(() => { expect(head(r)).toMatch(/^12月25日：出行大凶，能改就改到/); expect(r.container.querySelector('.dj-ans')!.textContent).not.toContain('12月24日'); }, { timeout: 8000 });
    noPast(r, '2026-12-25', '2026-12-25');
  }, 30000);
  it('出发日已经过去：照说当天的结论，不劝改期、不推日子', async () => {
    vi.setSystemTime(new Date(2026, 11, 28, 10, 5));
    const r = await go('2026-12-25');
    await new Promise((f) => setTimeout(f, 800)); // 等前后几天的等级也取回来
    expect(head(r)).toBe('12月25日：出行大凶');
    expect(r.container.querySelector('.dj-ans-say')!.textContent).toBe('这一天已经过了，下面是当天的说法。');
    expect(noPast(r, '2026-12-25', '2026-12-28')).toEqual([]);
  }, 30000);
  it('慢网：等的时候只说正在看，不先给专书的结论，也不给分享', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const r = await go('2027-03-12', '', '', /正在看这天出行的等级…/);
    expect(head(r)).toBe('2027年3月12日：正在看这天出行的等级…');
    expect(r.container.querySelector('.dj-ans')!.textContent).not.toMatch(/专书说|宜出门|好日子|照常去，挑/);
    expect(r.container.querySelector('.dj-ans-rows > div')!.textContent).toBe('几点出发好正在取…');
    expect(r.container.querySelectorAll('.dj-result button')).toHaveLength(0);
  }, 30000);
  it('断网：选日子的结论取不到就说取不到，不拿出行专书的说法顶上；重试取回来', async () => {
    net = false;
    const r = await go('2027-03-10', '', '', /没取到/);
    expect(head(r)).toBe('2027年3月10日：出行的结论没取到');
    const card = r.container.querySelector('.dj-ans')!;
    expect(card.textContent).not.toMatch(/出行(大凶|凶|平|次吉|上吉)|专书说|宜出门|好日子|照常去，挑/);
    expect(card.querySelector('.dj-ans-say')!.textContent).toBe('网络可能断了或太慢，连上网后这里显示「选日子」里「出行」这一天的结论。方向和老书的说法不用联网，下面照列，仅供参考。重试');
    await waitFor(() => expect(card.querySelector('.dj-ans-rows > div')!.textContent).toBe('几点出发好没取到连上网后显示'), { timeout: 8000 });
    expect([...r.container.querySelectorAll('.dj-result button')].map((b) => b.textContent)).toEqual(['重试']); // 没有结论就不给分享
    net = true;
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '重试')!);
    await waitFor(() => expect(head(r)).toMatch(/^2027年3月10日：出行大凶/), { timeout: 8000 });
    await waitFor(() => expect(card.querySelector('.dj-ans-rows > div')!.textContent).toMatch(/^几点出发好(最好 ?)?.时（/), { timeout: 8000 });
  }, 40000);
  it('出发日离今天不到 8 天，前后都找，先给近的；不推当天（12月24日就是今天，iPhone 实拍 App-8）', async () => {
    const r = await go('2026-12-27', '09:30', '东南');
    await waitFor(() => { expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('12月27日：出行凶，能改就改到1月5日（平）' /* 12月29日逢杨公忌，不荐 */); }, { timeout: 8000 }); // 大字只写一天
    // 巳时往东南：鹤神、太白、《碧玉经》都没有另说，小标题下面不留空
    const h4 = [...r.container.querySelectorAll('h4')].find((h) => h.textContent === '往东南去')!;
    expect(h4.nextElementSibling!.textContent).toBe('鹤神、太白这天都不在这一边，《碧玉经》也没说忌；巳时往这边，书上没有另外的说法。');
  }, 30000);
  it('好日子只有一两个时辰能用的：钟点写在头一行「几点出发好」，大字不写「只有…能用」（12-25 清单二高 10：和「照常出门」打架）', async () => {
    const r = await go('2027-02-05'); // 除夕，次吉（1.43.0 前是上吉）
    expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('2027年2月5日：出行次吉，适合出门');
    await waitFor(() => expect(r.container.querySelector('.dj-ans-rows > div')!.textContent!.replace(/[\s\u200b\u2060]/g, '')).toMatch(/^几点出发好最好卯时（5–7点.*19–21点/), { timeout: 8000 });
  }, 30000);
  it('白天没有能用的时辰的那天，和选日子同一句「照常走」，钟点照时辰盘', async () => {
    const r = await go('2027-01-05'); // 小寒 22:10 才交节
    expect(r.container.querySelector('.dj-ans-head')!.textContent).toBe('2027年1月5日：出行平，照常走，几点上路都行');
  }, 30000);
});

describe('古书论日：禽星、人神对着原书逐字对一轮', () => {
  const bt = Object.fromEntries(BOOK_DAY_TABLES.map((f) => [f.split('/').pop()!, JSON.parse(readFileSync(`../../docs/${f}`, 'utf8'))]));
  const day0 = Solar.fromYmd(2026, 10, 1);
  const at = (k: number) => { const s = day0.next(k), l = s.getLunar(); return { s, l, es: bookDay(s.getYear(), s.getMonth(), s.getDay(), bt) }; };
  const rows = (es: ReturnType<typeof bookDay>, book: string) => { const e = es.find((x) => x.book === book)!; return { e, m: Object.fromEntries(e.lines.map((x) => [x.label, x.text])) }; };
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';

  it('《禽星易见》：二十八宿名、日禽夜禽、暗金、伏断、七元四将（连着 480 天）', () => {
    // 原文「二十八宿名」
    const NAMES = '角木蛟　亢金龙　氐土貉　房日兔　心月狐　尾火虎　箕水豹　斗木蟹　牛金牛　女土蝠　虚日鼠　危月燕　室火猪　壁水㺄　奎木狼　娄金狗　胃土雉　昴日鸡　毕月乌　觜火猴　参水猿　井木犴　鬼金羊　柳土獐　星日马　张月鹿　翼火蛇　轸水蚓'.split('　');
    // 原文「日禽斗牛危奎娄胃𭥦毕觜参井鬼柳星张室，夜禽角亢氐房心尾箕女虚壁翌轸」（𭥦＝昴、翌＝翼）
    const RI = '斗牛危奎娄胃昴毕觜参井鬼柳星张室', YE = '角亢氐房心尾箕女虚壁翼轸';
    const ANJIN = '亢牛娄鬼'; // 「暗曜即亢牛娄鬼四金也……凡日时直之即暗金也，诸事忌之」
    const FUDUAN = '子虚丑斗寅嫌室卯女辰箕巳泊房午角未张申忌鬼酉觜戌胃亥壁'.replace(/[嫌泊忌]/g, ''); // 伏断诗
    const YUAN = '虚奎毕鬼翼氐箕'; // 「一元虚二元奎三元毕四元鬼五元翼六元氐七元箕」
    expect(NAMES).toHaveLength(28);
    expect(RI.length + YE.length).toBe(28);
    const xiu: string[] = [];
    let jz = -1, seen = new Set<string>(), yuans = new Set<number>();
    for (let k = 0; k < 480; k++) {
      const { l, es } = at(k), { e, m } = rows(es, '《禽星易见》'), gz: string = l.getDayInGanZhi();
      const name = /^(.{3})（(.)曜）$/.exec(m['值日禽'])!;
      const i = NAMES.indexOf(name[1]);
      expect(i, m['值日禽']).toBeGreaterThanOrEqual(0);
      expect(name[2]).toBe(name[1][1]); // 角木蛟 → 木曜
      if (k) expect(i, `第 ${k} 天`).toBe((NAMES.findIndex((n) => n[0] === xiu[k - 1]) + 1) % 28); // 一天一宿，照书上的次序轮
      xiu.push(name[1][0]);
      seen.add(name[1]);
      expect(e.title).toBe(`值日禽：${name[1]}`);
      expect(m['昼夜']).toBe(RI.includes(xiu[k]) ? '日禽' : '夜禽');
      expect(YE.includes(xiu[k])).toBe(!RI.includes(xiu[k]));
      expect(!!m['暗金']).toBe(ANJIN.includes(xiu[k]));
      expect(!!m['伏断']).toBe(FUDUAN[FUDUAN.indexOf(gz[1]) + 1] === xiu[k]);
      if (m['伏断']) expect(m['伏断']).toBe(`${gz[1]}日逢${xiu[k]}宿为伏断，极凶，只宜出兵截路把隘`);
      if (gz === '甲子') jz = k;
      if (jz < 0) continue;
      // 七元：甲子日值虚是一元……；甲子、己卯、甲午、己酉四天值日的宿是四将，各管十五天
      const n = k - jz, y = YUAN.indexOf(xiu[jz]);
      expect(y, `甲子日值${xiu[jz]}`).toBeGreaterThanOrEqual(0);
      yuans.add(y);
      expect(m['七元']).toBe(`第${'一二三四五六七'[y]}元第 ${n + 1} 日，当令将星${xiu[jz + Math.floor(n / 15) * 15]}宿`);
    }
    expect(seen.size).toBe(28);
    expect(yuans.size).toBe(7);
    // 原书各宿「遇某元某日为将星」和七元表互相对得上
    for (const x of bt['B043-qinxing.json'].xiu28) {
      const j = (x.jiangxing.includes('应为') ? /应为(.)元(..)/ : /^(.)元(..)/).exec(x.jiangxing)!; // 心宿原文作「六元甲子」，和氐宿重了，录文已注按四将推算应为甲午
      expect(bt['B043-qinxing.json'].qiyuan['一二三四五六七'.indexOf(j[1])].si_jiang[j[2]], x.name).toBe(x.xiu);
    }
  });

  it('《备急千金要方》卷二十九：逐日、日干、日支、建除、四季人神（连着 90 天）', () => {
    const jian = (t: string) => [...t].map((c) => ({ 內: '内', 懸: '悬', 髮: '发', 齒: '齿', 氣: '气', 衝: '冲', 顳: '颞', 顬: '颥', 陽: '阳', 脅: '胁', 關: '关', 頭: '头', 項: '项', 腎: '肾', 腳: '脚', 臍: '脐', 兩: '两', 臺: '台', 脛: '胫', 頂: '顶', 發: '发', 滿: '满', 執: '执', 開: '开', 閉: '闭', 時: '时', 闕: '阙', 陰: '阴', 際: '际' } as Record<string, string>)[c] ?? c).join('');
    // 原文「日辰忌」
    const ZHURI = jian('一日足大趾　二日外踝　三日股內　四日腰　五日口舌咽懸雍　六日足小趾（《外臺》云：手小指）　七日內踝　八日足腕　九日尻　十日背腰　十一日鼻柱（《千金翼》云：及眉）　十二日髮際　十三日牙齒　十四日胃脘　十五日遍身　十六日胸乳　十七日氣衝（《千金翼》云：及脅）　十八日腹內　十九日足趺　二十日膝下　二十一日手小指　二十二日伏兔　二十三日肝俞　二十四日手陽明兩脅　二十五日足陽明　二十六日手足　二十七日膝　二十八日陰　二十九日膝脛顳顬　三十日關元下至足心（《外臺》云：足趺上）').split('　');
    // 原文「十干十二支人神忌日」
    const GAN = jian('甲日頭　乙日項　丙日肩臂　丁日胸脅　戊日腹　己日背　庚日膝　辛日腳　壬日腎　癸日足').split('　');
    const JISHI = jian('甲乙日忌寅時頭　丙丁日忌辰時耳　戊己日忌午時發　庚辛日忌申時（闕文）　壬癸日忌酉時足').split('　');
    const ZHIRI = jian('子日目　丑日耳　寅日口（《外臺》云：胸面）　卯日鼻（《外臺》云：在脾）　辰日腰　巳日手（《外臺》云：頭口）　午日心　未日足（《外臺》云：兩足心）　申日頭（《外臺》云：二肩）　酉日背（《外臺》云：脛）　戌日項（《外臺》云：咽喉）　亥日頂（《外臺》云：臂脛）').split('　');
    const JIANCHU = jian('建日申時頭（《外臺》云：足）　除日酉時膝（《外臺》云：股）　滿日戌時腹　平日亥時腰背　定日子時心　執日丑時手　破日寅時口　危日卯時鼻　成日辰時唇　收日巳時足（《外臺》云：頭）　開日午時耳　閉日未時目').split('　');
    const SIJI = jian('春左脅　秋右脅　夏在臍　冬在腰').split('　'); // 「皆凶」
    const alt = (x: string, head: string) => x.replace(/（《外台》云：(.+)）$/, head);
    expect(ZHURI).toHaveLength(30);
    const days = new Set<number>(), gans = new Set<string>(), zhis = new Set<string>(), jcs = new Set<string>(), seasons = new Set<string>();
    for (let k = 0; k < 90; k++) {
      const { l, es } = at(k), { e, m } = rows(es, '《备急千金要方》'), gz: string = l.getDayInGanZhi(), ld: number = l.getDay();
      const src = ZHURI[ld - 1], part = /日(.+?)(（.+）)?$/.exec(src)!;
      expect(src.startsWith(`${ld <= 10 ? '一二三四五六七八九十'[ld - 1] : ld < 20 ? `十${'一二三四五六七八九'[ld - 11]}` : ld === 20 ? '二十' : ld < 30 ? `二十${'一二三四五六七八九'[ld - 21]}` : '三十'}日`)).toBe(true);
      expect(m['逐日人神'], `农历${ld}日`).toBe(`农历${l.getDayInChinese()}，在${part[1]}${part[2] ?? ''}`);
      expect(e.title).toBe(`人神在${part[1] === '阴' ? '下身' : part[1]}`);
      expect(m['日干人神']).toBe(GAN.find((x) => x[0] === gz[0])!.replace('日', '日在'));
      const js = JISHI.find((x) => x.slice(0, 2).includes(gz[0]))!.replace('忌', '').replace('时', '时，在');
      expect(m['日干忌时']).toBe(js.replace('，在（阙文）', '')); // 庚辛日申时下原书缺字，不补
      expect(m['日支人神']).toBe(alt(ZHIRI.find((x) => x[0] === gz[1])!, '（另说：$1）').replace('日', '日在'));
      const jc = '建除满平定执破危成收开闭'[(ZHI.indexOf(gz[1]) - ZHI.indexOf(l.getMonthZhi()) + 12) % 12];
      expect(m['建除人神']).toBe(alt(JIANCHU.find((x) => x[0] === jc)!, '（另说：$1）').replace('时', '时在'));
      const season = '冬冬春春春夏夏夏秋秋秋冬'[ZHI.indexOf(l.getMonthZhi())];
      expect(m['四季人神']).toBe(SIJI.find((x) => x[0] === season)!.replace(/^(.)在?/, '$1季在'));
      days.add(ld); gans.add(gz[0]); zhis.add(gz[1]); jcs.add(jc); seasons.add(season);
    }
    expect([days.size, gans.size, zhis.size, jcs.size]).toEqual([30, 10, 12, 12]);
    expect(seasons.size).toBeGreaterThanOrEqual(2);
    // 白话：手阳明、两胁是两处，不只说两肋
    const d24 = Array.from({ length: 60 }, (_, k) => at(k)).find((x) => x.l.getDay() === 24)!;
    expect(rows(d24.es, '《备急千金要方》').e.plain).toContain('这天在手阳明两胁（手臂上手阳明经一线和两肋）');
  });
});
