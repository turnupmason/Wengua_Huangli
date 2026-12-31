/**
 * 第三十批第 3 组：宿曜本命宿、本命与流年、文昌位与考试、神诞与斋日——逐条拿出处核对后改的，各留一条。
 * 出处：刻本录文 docs/sources/data/B018-huikan-wen.txt（PDF030、PDF044–045）、B056-tables.json、docs/sources/tools/wenchang.md。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WED_NOTE, LIFE, STARS, lifeOf } from '../src/domain/benming';
import { birthGz } from '../src/domain/lichun';
import { toBeijing } from '../src/services/jia';
import { SHEN } from '../src/domain/lunarNext';
import { findShen, nextDays, shendanDay } from '../src/domain/shendan';
import { SHENDAN } from '../src/domain/shendanData';
import { dayFor, lunarOf, xiuOf } from '../src/domain/suyao';
import BenmingTool from '../src/ui/dianji/tools/BenmingTool';
import { readRemind } from '../src/services/remind';
import { RemindView } from '../src/ui/RemindView';
import ShendanTool, { titleOf } from '../src/ui/dianji/tools/ShendanTool';
import SuyaoTool, { settle } from '../src/ui/dianji/tools/SuyaoTool';
import WenchangTool from '../src/ui/dianji/tools/WenchangTool';
import { mainZhi, wenchang, type Wenchang } from '../src/domain/wenchang';

const fake = vi.hoisted(() => ({ ruxue: '凶', often: '' })); // ruxue 换成「吉」：文昌日只宜入学拜师；often 填等级：宿曜一周七天选日子里的事都给这个等级（不填照旧走真接口）
vi.mock('../src/services/api', async (orig) => {
  const real = await orig<typeof import('../src/services/api')>();
  return {
    ...real,
    fetchLeaf: async (d: string) => ({ date: d, yi: [], ji: [], hours: [], tiers: { kaoshi: '凶', ruxue: fake.ruxue } }),
    fetchOften: (...a: Parameters<typeof real.fetchOften>) => (fake.often ? Promise.resolve({ days: Array.from({ length: a[1] }, (_, k) => ({ date: new Date(Date.parse(a[0]) + k * 864e5).toISOString().slice(0, 10), tiers: a[2].map(() => ({ tier: fake.often })) })) } as never) : real.fetchOften(...a)),
    fetchZiliao: (...a: Parameters<typeof real.fetchZiliao>) => (fake.ruxue === '凶' ? real.fetchZiliao(...a) : Promise.resolve({ hours: [] } as never)),
  };
});
const root = (f: string) => readFileSync(resolve(__dirname, '..', f), 'utf8');
const btn = (c: HTMLElement, name: RegExp) => [...c.querySelectorAll('button')].find((b) => name.test(b.textContent ?? ''))!;
const text = (c: HTMLElement) => c.querySelector('.dj-result')!.textContent ?? '';
const setDate = (c: HTMLElement, v: string, i = 0) => fireEvent.change(c.querySelectorAll('input[type=date]')[i], { target: { value: v } });
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T04:00:00Z')); // 各时区都是 12 月 24 日
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { fake.ruxue = '凶'; fake.often = ''; cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); history.replaceState(null, '', '#/'); });

describe('神诞与斋日', () => {
  it('两处错字照刻本改：五月初五「地祇」、六月初四「南赡部洲」', () => {
    const wen = root('../../docs/sources/data/B018-huikan-wen.txt');
    expect(wen).toContain('地祇溫元帥聖誕'); expect(wen).toContain('南贍部洲轉大法輪');
    const at = (m: number, d: number) => SHENDAN.filter((x) => x[0] === m && x[1] === d).map((x) => x[4]).join('');
    expect(at(5, 5)).toContain('地祇温元帅圣诞'); expect(at(6, 4)).toContain('南赡部洲转大法轮');
    expect(JSON.stringify(SHENDAN)).not.toMatch(/地祗|南瞻部洲/);
  });
  it('「接下来的日子」里神诞一天不漏：正月十三刘猛将军原来被跳过', () => {
    for (const from of ['2027-02-10', '2026-12-24', '2027-09-30']) {
      const xs = nextDays(from, 6), got = new Set(xs.map((x) => x.date));
      for (let d = Date.parse(from) + 864e5; d <= Date.parse(xs[xs.length - 1].date); d += 864e5) {
        const x = shendanDay(new Date(d).toISOString().slice(0, 10));
        if (x.shen.length || x.zhai) expect(got.has(x.date), `${from} → ${x.date}`).toBe(true);
      }
    }
    expect(nextDays('2027-02-10', 6).find((x) => x.date === '2027-02-18')?.shen[0].text).toContain('刘猛将军');
  });
  const day = async (d: string) => { const { container: c } = render(<ShendanTool />); setDate(c, d); fireEvent.click(btn(c, /查一查/)); await waitFor(() => expect(text(c)).toContain('农历')); return c; };
  it('不是谁的生日的那几条（腊月初一「念经一卷」）不叫「神佛生日」，也不解释「圣诞」', async () => {
    const t = text(await day('2027-01-08'));
    expect(t).toContain('书上记的念经一卷'); expect(t).not.toContain('「圣诞」就是');
    cleanup();
    const g = text(await day('2027-03-26')); expect(g).toMatch(/观音菩萨圣诞「圣诞」就是神佛的生日/); expect(g.match(/观音菩萨圣诞/g)).toHaveLength(1); // 大字说了，下面不再列一行
  });
  it('九皇斋那几天不在十斋日里，不能只说「斋日：不是」', async () => {
    expect(text(await day('2027-10-08'))).toMatch(/世人斋戒.*斋日不在十斋日里/);
  });
  it('小月的月底说一声记在三十的那几位（2026 年七月廿九：地藏王菩萨）', async () => {
    expect(text(await day('2026-09-10'))).toMatch(/三十那天的地藏王菩萨圣诞。这个月只有二十九天/);
  });
  it('连着几天的写明是哪一条，不写「同上」', async () => {
    const t = text(await day('2027-02-10'));
    expect(t.match(/显大神通降魔/g)).toHaveLength(1); expect(t).toMatch(/2月13日到2月20日，农历正月初八到十五/); expect(t).not.toContain('同上');
  });
  const find = async (d: string, q: string) => {
    const { container: c } = render(<ShendanTool />);
    fireEvent.click(btn(c, /找神佛/)); setDate(c, d);
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(text(c)).toContain('按农历算'));
    return c;
  };
  it('头一颗按钮跟着那一天：常拜的几位照提醒，别的神诞、迎财神放进日历，说法都是「前一晚提醒我」；没有神诞的才是初一、十五', async () => {
    for (const [d, want] of [['2027-03-26', '前一晚提醒我'], ['2027-02-10', '前一晚提醒我'], ['2027-02-18', '前一晚提醒我'], ['2026-12-24', '初一、十五前一晚提醒我'], ['2027-03-08', '初一、十五前一晚提醒我']]) {
      const c = await day(d); await waitFor(() => expect(c.querySelector('.dj-share button')?.textContent, d).toBe(want)); cleanup();
    }
  });
  it('叫「真人」的是好几位，大字写最近的那一位；观音两个日子还是一位', async () => {
    const go = async (q: string) => { const { container: c } = render(<ShendanTool />); fireEvent.click(btn(c, /找神佛/)); fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); fireEvent.click(btn(c, /查一查/)); await waitFor(() => expect(c.querySelector('.dj-ans-head')).toBeTruthy()); return [c.querySelector('.dj-ans-head')!.textContent!, c.querySelector('.dj-ans-say')!.textContent!].map((s) => s.replace(/[\u2060\u200b]/g, '')); };
    const [head, say] = await go('真人');
    expect(head).toMatch(/^.+真人圣诞：2027年/); expect(say).toBe('名字里有「真人」的有 11 位，从2027年3月8日往后，最近的排在前面。'); cleanup();
    const [h2, s2] = await go('观音');
    expect(h2).toBe('观音：2027年3月26日（周五）'); expect(s2).toContain('一年有 2 个日子');
  });
  it('找神佛：换成下一年的日子以后按先后排，前五个才是「最近的」', async () => {
    const c = await find('2026-06-01', '真人');
    const ds = [...c.querySelectorAll('.dj-ans-rows dd')].map((x) => /(\d{4})年(\d+)月(\d+)日/.exec(x.textContent ?? '')!.slice(1).map((n) => n.padStart(2, '0')).join('-'));
    expect(ds[0]).toBe('2026-07-04'); expect(ds).toEqual([...ds].sort());
    expect(c.querySelector('.dj-ans-rows dd')!.textContent).toMatch(/7月4日（周六）/);
  });
  it('找神佛：一天记了几位的，一位一块（放不下整位换行，不把名字拆在两行）；字照旧', async () => {
    const c = await find('2026-06-01', '真人');
    const dd = [...c.querySelectorAll('.dj-ans-rows dd')].find((x) => /孙真人/.test(x.textContent ?? ''))!;
    expect(dd.querySelector('small')!.textContent).toBe('孙真人圣诞、郝真人圣诞');
    expect([...dd.querySelectorAll('small > .alm-nw')].map((x) => x.textContent)).toEqual(['孙真人圣诞、', '郝真人圣诞']);
    expect(c.querySelector('.sd-pick.is-3')!.querySelectorAll('button')).toHaveLength(3); // 「查什么」三颗：超大字也三格等分（toolResults.css）
    expect(root('src/ui/dianji/toolResults.css')).toMatch(/data-fs='3'\] \.app \.dj-tool \.sd-pick\.is-3 \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
  });
  it('点开某一天、某位神，有「分享图片」「复制文字」，复制的字里有那个日子；农历月那页只是列表，不出（D-0047 第 45 条）', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s: string) => { copied.push(s); } } });
    const open = async (mode: RegExp, d: string, q?: string) => {
      const { container: c } = render(<ShendanTool />); fireEvent.click(btn(c, /^这一天$/)); setDate(c, d); fireEvent.click(btn(c, mode));
      if (q) fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } });
      fireEvent.click(btn(c, /查一查/)); await waitFor(() => expect(text(c)).toMatch(/农历/)); return c;
    };
    const copy = async (c: HTMLElement) => { copied.length = 0; expect(btn(c, /分享图片/)).toBeTruthy(); fireEvent.click(btn(c, /复制文字/)); await waitFor(() => expect(copied).toHaveLength(1)); return copied[0].split('\n'); };
    // 这一天：2027-03-26 是农历二月十九，观音菩萨圣诞；今天是 2026-12-24，隔 92 天、跨年
    expect((await copy(await open(/这一天/, '2027-03-26'))).slice(0, 4)).toEqual(['神诞与斋日（问卦•黄历）', '观音菩萨圣诞：2027年3月26日', '周五，农历二月十九', '出自《玉匣记》']);
    cleanup();
    // 今年的不写年份；十斋日（冬月十八）说是十斋日
    const zhai = await copy(await open(/这一天/, '2026-12-26'));
    expect(zhai.slice(1, 4)).toEqual(['十斋日：12月26日', '周六，农历冬月十八', '出自《玉匣记》']);
    expect(zhai.join()).not.toMatch(/还有 \d+ 天/); // 发出去的隔天就不准，只写日期（盲审五 w48m-20）
    cleanup();
    // 正月初五：和「找财神」说同一件事
    const wu = await open(/这一天/, '2027-02-10'); // 正月初五
    expect((await copy(wu))[1]).toBe('正月初五迎财神：2027年2月10日');
    expect(text(wu)).toContain('是正月初五，民间迎财神');
    cleanup();
    // 找神佛：关公最近的是五月十三，书上那句是「关圣帝君降神」，名目叫「降神日」（和提醒、日历订阅同一个，D-0047 第 55 条）
    const g = await copy(await open(/找神佛/, '2026-12-24', '关公'));
    expect(g.slice(1, 5)).toEqual(['关圣帝君降神日：2027年6月17日', '周四，农历五月十三', '出自《玉匣记》', expect.stringMatching(/^《玉匣记》一年记了 2 个日子：农历五月十三、\S+月\S+；民间也有六月廿四拜的$/)]);
    cleanup();
    // 财神：头一行是民间的正月初五，照实说不出自书
    const cai = await copy(await open(/找神佛/, '2026-12-24', '财神'));
    expect(cai[1]).toBe('迎财神：2027年2月10日'); expect(cai[2]).toBe('周三，农历正月初五'); expect(cai[3]).toMatch(/^民间迎财神的习俗；《玉匣记》另记了 \d+ 个财神的日子$/);
    cleanup();
    // 观音六月十九是「成道日」，不叫圣诞：这一天的页面、复制出去的字都这么叫；书上那句照录
    const dao = await open(/这一天/, '2027-07-22');
    expect(dao.querySelector('.dj-ans-head')!.textContent).toContain('观音菩萨成道日');
    expect(text(dao)).toMatch(/书上记的观音菩萨成道(?!日)/); expect(text(dao)).not.toContain('观音菩萨圣诞');
    expect((await copy(dao)).slice(1, 3)).toEqual(['观音菩萨成道日：2027年7月22日', '周四，农历六月十九']);
    cleanup();
    // 小标签：成道、降神那天不标「神诞」；找神佛列出来的名目也带「日」
    const liu = await open(/农历月/, '2027-07-22'), tags = [...liu.querySelectorAll('.dj-tt li')].map((x) => x.textContent ?? '');
    expect(tags.find((x) => x.includes('观音菩萨成道'))).toMatch(/^神佛/); expect(tags.find((x) => x.includes('关圣帝君圣诞'))).toMatch(/^神诞/);
    cleanup();
    const gg = text(await open(/找神佛/, '2026-12-24', '关公')); expect(gg).toContain('关圣帝君降神日'); expect(gg).toContain('关圣帝君圣诞');
    cleanup();
    // 找财神、找关公的页面上也是这个叫法
    expect(text(await open(/找神佛/, '2026-12-24', '财神'))).toMatch(/正月初五，民间迎财神：2027年2月10日/); expect(document.body.textContent).not.toContain('接财神');
    cleanup();
    // 分享图的大字只有两行、一行放九个字上下：写成「名目：日子」，冒号前后各自一行放得下（原来「…在2027年3月26日（周五）」图上被截成「2027年3月…」）
    for (const big of [g[1], cai[1], '观音菩萨圣诞：2027年3月26日']) big.split('：').forEach((half) => expect(half.replace(/\d/g, '').length + (half.match(/\d/g)?.length ?? 0) * 0.55).toBeLessThanOrEqual(9));
    // 书里没有的、农历月那页的列表：不出
    const none = await open(/找神佛/, '2026-12-24', '三山国王'); expect(btn(none, /复制文字/)).toBeUndefined();
    cleanup();
    const month = await open(/农历月/, '2026-08-20'); expect(text(month)).toContain('农历2026年七月'); expect(btn(month, /复制文字/)).toBeUndefined();
  });
  it('找神佛：那一年七月没有三十的，说清是没有三十，不说「已过」', async () => {
    const t = text(await find('2026-06-01', '地藏'));
    expect(t).toContain('七月没有三十的，给的是下一年的日子'); expect(t).not.toContain('已过的');
    expect(t).toContain('2027年8月31日');
  });
  it('提醒页上能勾的十四位，照那里的叫法在「找神佛」里都找得到，日子是同一天（原来文昌帝君、释迦佛找不到）', () => {
    for (const [n, ds] of SHEN) { const hits = findShen(n.replace(/（.*/, ''), 2027); for (const [m, d] of ds) expect(hits.some((h) => h.m === m && h.d === d), `${n} ${m}/${d}`).toBe(true); }
    for (const [q, key] of [['观世音菩萨', '观音'], ['释迦牟尼佛', '释迦文佛'], ['真武大帝', '真武'], ['碧霞元君', '泰山顶上娘娘'], ['丘处机', '邱真人'], ['道德天尊', '太上老君']]) expect(findShen(q, 2027)[0]?.text, q).toContain(key);
    expect(findShen('道德天尊', 2027).map((h) => `${h.m}/${h.d}`)).toEqual(['2/15']); // 不是七月初七「道德腊」
    expect(findShen('三山国王', 2027)).toEqual([]); // 书里没有的照旧说没有
  });
  it('加到日历的标题只写查的那一位：六月廿三记了四位，查关公的是「关圣帝君圣诞」', () => {
    expect(titleOf('火神圣诞。关圣帝君圣诞。王灵官圣诞。马神圣诞。', '关公')).toBe('关圣帝君圣诞');
    expect(titleOf('太上老君圣诞，诵《感应篇》一遍，有十千万功德。精忠岳元帅圣诞。', '岳飞')).toBe('精忠岳元帅圣诞');
    expect(titleOf('增福财神圣诞。', '财神')).toBe('增福财神圣诞');
  });
  it('网页里点「提醒我」：到提醒页勾着的就是刚才要的那一样，不是「每天宜什」', async () => {
    const boxes = () => Object.fromEntries([...document.querySelectorAll<HTMLInputElement>('.remind-feeds input')].map((x) => [x.parentElement!.textContent!.slice(0, 4), x.checked]));
    const url = () => decodeURIComponent(document.querySelector<HTMLInputElement>('[aria-label="订阅地址"]')!.value);
    let c = await find('2026-12-24', '关公');
    fireEvent.click(btn(c, /前一晚提醒我/));
    expect(location.hash).toBe('#/tixing?to=gods'); expect(readRemind().gods).toEqual(['关圣帝君']);
    cleanup(); render(<RemindView />);
    await waitFor(() => expect(document.querySelector('.remind-feeds')).toBeTruthy());
    expect(Object.values(boxes())).toEqual([false, false, false, false, false]);
    expect(url()).toMatch(/[?&]k=god&g=关圣帝君/);
    cleanup(); localStorage.clear(); history.replaceState(null, '', '#/');
    ({ container: c } = render(<ShendanTool />)); fireEvent.click(btn(c, /^农历月$/)); fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(btn(c, /初一、十五前一晚提醒我/)).toBeTruthy());
    fireEvent.click(btn(c, /初一、十五前一晚提醒我/));
    expect(location.hash).toBe('#/tixing?to=moon'); expect(readRemind().moon).toBe(true);
    cleanup(); render(<RemindView />);
    await waitFor(() => expect(document.querySelector('.remind-feeds')).toBeTruthy());
    expect(boxes()).toMatchObject({ '初一、十': true, 每天宜什: false });
    expect(url()).toMatch(/[?&]k=moon(&|$)/);
  }, 30000);
  it('「提醒我」「加到日历」各占一行', () => {
    expect(root('src/ui/dianji/tools/Shendan.css')).toMatch(/\.dj-share:has\(> \.add-cal\) > button \{ grid-column: 1 \/ -1; \}/);
  });
});

describe('宿曜本命宿', () => {
  it('「坏」「危」位的日子不宜剪指甲（卷上「衰危壞…剃頭剪甲」）', () => {
    expect(root('../../docs/sources/data/B056-tables.json')).toMatch(/"衰危壞": "[^"]*剃頭剪甲/);
    expect(settle('坏', () => undefined).bu).toContain('剪指甲');
    const days = Array.from({ length: 27 }, (_, i) => dayFor('参', new Date(Date.parse('2026-12-24') + i * 864e5).toISOString().slice(0, 10)));
    for (const n of ['衰', '危', '坏']) expect(days.find((d) => d.pos.name === n)!.shang, n).toContain('剪指甲');
  });
  it('闰月生的、要看的日子在闰月的：照实说经书没讲、这里按所闰的那个月算（D-0047 第 6 条）', async () => {
    expect(root('../../docs/sources/books/B056.md')).toContain('闰月取望宿法经未说');
    const go = async (birth: string, day?: string) => { const { container: c } = render(<SuyaoTool />); setDate(c, birth); if (day) setDate(c, day, c.querySelectorAll('input[type=date]').length - 1); fireEvent.click(btn(c, /看本命宿/)); await waitFor(() => expect(text(c)).toContain('本命宿：')); return text(c); };
    const leap = await go('2020-06-01'); // 闰四月初十
    expect(leap).toContain('本命宿按农历生日（闰四月初十）定，不会换；经书没说闰月怎么算，这里按所闰的那个月算'); expect(leap).toContain('生在闰月：经书没说闰月怎么算');
    cleanup();
    const plain = await go('2020-05-02'); // 四月初十，同一宿
    expect(plain).not.toContain('闰月'); expect(/本命宿：(.)宿/.exec(plain)![1]).toBe(/本命宿：(.)宿/.exec(leap)![1]);
    cleanup();
    let d = '2028-06-01'; while (!dayFor('参', d).leap) d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10); // 2028 年闰五月
    expect(await go('1996-06-15', d)).toContain('这天在闰月，经书没说闰月怎么算，这里按所闰的那个月算。');
  });
  it('神诞的名目和提醒、日历订阅用的那份（lunarNext.ts 的 SHEN）逐个对上：书上不是圣诞的那天叫成道日、降神日', () => {
    for (const [n, ds] of SHEN) for (const [m, d, what] of ds) {
      const t = SHENDAN.filter(([sm, sd]) => sm === m && sd === d).map(([, , , , x]) => x).join('');
      const mine = titleOf(t, n.replace(/（.*/, '').replace(/娘娘$/, ''));
      if (what) expect(mine, `${n} ${m}/${d}`).toBe(what);
      else expect(mine, `${n} ${m}/${d}`).toMatch(/圣诞/);
    }
    expect(titleOf('火神圣诞。关圣帝君圣诞。王灵官圣诞。马神圣诞。', '关公')).toBe('关圣帝君圣诞'); // 六月廿三还叫圣诞
  });
  it('出生日期照填的那天查农历，折叠里说一句；分享、复制里的日子不在今年的带年份（D-0047 第 54 条；第 5 组核图看到「1月5日：…」）', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s: string) => { copied.push(s); } } });
    const go = async (day: string) => { const { container: c } = render(<SuyaoTool />); const n = c.querySelectorAll('input[type=date]').length - 1; setDate(c, '1996-06-15'); setDate(c, '2026-12-30', n); setDate(c, day, n); fireEvent.click(btn(c, /看本命宿/)); await waitFor(() => expect(text(c)).toContain('本命宿：')); fireEvent.click(btn(c, /复制文字/)); await waitFor(() => expect(copied.length).toBeGreaterThan(0)); const s = copied.pop()!; copied.length = 0; return { c, s }; };
    const a = await go('2027-01-05');
    expect(a.s).toMatch(/\n2027年1月5日：/); expect(a.s).not.toMatch(/\n1月5日：/);
    expect(text(a.c)).toContain('本命宿只看出生的日子，不看几点。在国外出生的，也照填的这一天查农历，不换成北京时间');
    cleanup();
    const b = await go('2026-12-26'); // 今年的不写年份
    expect(b.s).toMatch(/\n12月26日：/); expect(b.s).not.toContain('2026年');
  });
  it('超大字也排得下：三九表首行写「第一位」、命业胎各在宿名下面，四列等分；标题在逗号后折', async () => {
    const { container: c } = render(<SuyaoTool />); setDate(c, '1996-06-15'); fireEvent.click(btn(c, /看本命宿/)); await waitFor(() => expect(text(c)).toContain('本命宿：'));
    const t = c.querySelector('.dj-table.is-compact')!, first = [...t.querySelectorAll('tbody tr')[0].children];
    expect(first[0].textContent).toBe('第一位'); expect(first.slice(1).map((x) => x.querySelector('.dj-cell-src')!.textContent)).toEqual(['命', '业', '胎']);
    expect(first[1].textContent).toBe(`${/本命宿：(.)宿/.exec(text(c))![1]}命`); // 头一格就是本命宿
    // 大字里注读音的括号：补的半格收在「参宿」那一块的尾巴上，括号自己是下一块的头一个字——折到行首时顶到左边线（line-start 连结果页查）
    const hd = [...c.querySelector('.dj-ans-head')!.querySelectorAll(':scope > .alm-nw, :scope > * > .alm-nw')].slice(-2);
    expect(hd.map((x) => x.textContent)).toEqual(['参宿', '（参读 shēn）']);
    expect(hd[0].lastElementChild!.className).toBe('zw zh'); expect(hd[1].firstElementChild!.className).toBe('pq-l'); expect(hd[1].firstElementChild!.textContent).toBe('（');
    expect([...c.querySelectorAll('h3.dj-h .alm-nw')].map((x) => x.textContent)).toEqual([expect.stringMatching(/起一周，$/), '宿曜说宜不宜']);
    expect([...c.querySelectorAll('.dj-more2 > summary')].map((x) => x.textContent).join()).not.toContain('卷上、卷下）'); // 折叠标题收短，卷上卷下在里面分开写
  });
  it('有「可以这样用」：这一周哪天顺、哪天要缓，照经里各位的宜忌说，和下面一周表同一份；大事以选日子为准（D-0047 第 45 条追加）', async () => {
    fake.often = '凶'; // 选日子里有的事这一周都凶：宿曜说宜的只剩选日子里没有的（收拾屋子、学习、交朋友），说不宜的都留着
    const { container: c } = render(<SuyaoTool />); setDate(c, '1996-06-15'); setDate(c, '2026-12-25', c.querySelectorAll('input[type=date]').length - 1); setDate(c, '2026-12-24', c.querySelectorAll('input[type=date]').length - 1); /* 草稿里可能留着上一条的日子，先改一下再改回今天 */ fireEvent.click(btn(c, /看本命宿/));
    await waitFor(() => expect(c.querySelector('.dj-todo')?.textContent).toContain('顺的日子'));
    expect(c.querySelector('.dj-todo h3')!.textContent).toBe('可以这样用');
    const todo = [...c.querySelectorAll('.dj-todo li')].map((x) => x.textContent ?? '');
    // 参宿的人，12 月 24 日起七天落在 安、危、成、坏、友、亲、业（手算：从参数到当天的宿，除以九看余数）
    expect(todo).toEqual([
      '这一周对你顺的日子：今天、12月26日、28日、29日。', // 今天宜什么，上面「今天宿曜怎么说」刚说过，不再说一遍；「安位」这类词留在原话里（第四十五批）
      '12月27日要缓一缓：书上说不宜出远门、搬家、谈生意、谈婚事、做新衣服、理发、剪指甲；已经定好的照常去，不用怕。',
      '理发、搬家、签约、出远门这些能选日子的事，以选日子为准；宿曜多一个参考就好。',
    ]);
    // 和一周表同一份：表里标「宜」的就是那四天，标「不宜」的就是那一天
    const rows = [...c.querySelectorAll('.dj-tt li')].map((li) => [li.querySelector('b')!.textContent!.replace(/\s.*/, ''), li.firstElementChild!.textContent]);
    expect(rows.filter(([, t]) => t === '宜').map(([d]) => d)).toEqual(['12月24日（周四）', '12月26日（周六）', '12月28日（周一）', '12月29日（周二）']);
    expect(rows.filter(([, t]) => t === '不宜').map(([d]) => d)).toEqual(['12月27日（周日）']);
    // 位次在书里：荣安成友亲各有所宜，衰危坏不宜出行等（卷上）
    for (const p of ['安', '成', '友', '亲']) expect(settle(p, () => undefined).bu).toBe('没有特别要避的');
    expect(settle('坏', () => undefined).bu).toContain('出远门');
    // 「可以这样用」在分享那排上面，和本命、文昌同一个次序
    expect(c.querySelector('.dj-todo')!.compareDocumentPosition(btn(c, /分享图片/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('没连上网、还没和黄历对过的：「可以这样用」不点哪天顺哪天缓，只留「以选日子为准」那句', async () => {
    const { container: c } = render(<SuyaoTool />); setDate(c, '1996-06-15'); fireEvent.click(btn(c, /看本命宿/));
    await waitFor(() => expect(text(c)).toContain('没连上网'));
    expect([...c.querySelectorAll('.dj-todo li')].map((x) => x.textContent)).toEqual(['理发、搬家、签约、出远门这些能选日子的事，以选日子为准；宿曜多一个参考就好。']);
  });
  it('本命宿只看农历月日，不看出生时刻和出生地（登记如此）：手算对过', () => {
    // 四月望宿是心：初七往回数 8 宿是星，初八是张；经文例「二月五日生」属毕
    expect(lunarOf('1990-05-01')).toMatchObject({ m: 4, d: 7 }); expect(xiuOf(4, 7)).toBe('星'); expect(xiuOf(4, 8)).toBe('张'); expect(xiuOf(2, 5)).toBe('毕');
    // 月底接月初不断：四月三十、五月初一都是参
    expect(xiuOf(4, 30)).toBe('参'); expect(xiuOf(5, 1)).toBe('参');
  });
  it('生日填到今天以后：说请再看一下年份，不出结果', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '2030-01-01' }] }));
    const { container: c } = render(<SuyaoTool />);
    fireEvent.click(btn(c, /看本命宿/));
    await waitFor(() => expect(c.textContent).toContain('本人的生日在今天以后，请再看一下年份。'));
    expect(text(c)).toBe('');
  });
  it('「对方」那排不摆本人自己；两口子同一天生的，另一位还在；折叠里那排不压着日期格（N11g-11）', () => {
    const chips = (sets: object) => {
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [sets] }));
      const { container: c } = render(<SuyaoTool />);
      return [...c.querySelectorAll('details .dj-chips button')].map((b) => b.textContent);
    };
    localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '小桃', birth: '1995-03-12' }));
    expect(chips({ name: '我家', single: true, birth: '1996-06-15' })).toEqual(['小桃的生日', '清空对方']);
    cleanup();
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1990-05-01' }] }));
    const { container: c } = render(<SuyaoTool />);
    fireEvent.click(btn(c, /^丈夫$/)); // 本人填了自己那天
    expect([...c.querySelectorAll('details .dj-chips button')].map((b) => b.textContent)).toEqual(['妻子的生日', '小桃的生日', '清空对方']);
    expect(root('src/ui/dianji/toolResults.css')).toMatch(/details > \.dj-chips \{ margin-top: 8px; \}/);
  });
  it('断网又没存过：不说「和黄历对过」，给一个重试', () => {
    const src = root('src/ui/dianji/tools/SuyaoTool.tsx');
    expect(src).toContain("off ? '没连上网，还没和黄历对过。' : ''");
    expect(src).toMatch(/\{off && <p className="dj-scope">\{tidy\('没连上网，上面只是经书的说法，还没和黄历对过；要办这些事，以选日子为准。'\)\}<button type="button" className="dj-inline" onClick=\{weekTiers\.retry\}>重试<\/button>/);
  });
  it('出处的写法：第四十轮起只在页底写一处，结果里不再另写', () => {
    const say = '《选择》（清代《古今图书集成》所收）';
    expect(root('src/ui/dianji/toolList.ts')).toContain(say); expect(root('src/ui/dianji/tools/SuyaoTool.tsx')).not.toContain(say);
  });
});

describe('本命与流年', () => {
  it('值年星照刻本补全：水星男「远行有财」、金星「婚姻嫁娶恐有肚腹之灾」', () => {
    const wen = root('../../docs/sources/data/B018-huikan-wen.txt').replace(/\s/g, '');
    expect(wen).toContain('大人見喜遠行有財'); expect(wen).toContain('婚姻嫁娶恐有肚腹之災');
    expect(Object.fromEntries(lifeOf('水星', '男'))).toMatchObject({ 钱: '出远门有财' });
    expect(LIFE.水星[1]).not.toHaveProperty('钱'); // 书上接着说「女人不利」
    expect(WED_NOTE.金星).toContain('办婚事的'); // r24h-6：原来放在「感情」一格，看感情的人得到一句肚子的病
    expect(STARS.水星.say).toContain('出远门有财'); expect(STARS.金星.say).toContain('办婚事的');
  });
  const run = async (birth: string, sex: RegExp) => {
    const { container: c } = render(<BenmingTool />);
    setDate(c, birth); fireEvent.change(c.querySelector('input[inputmode=numeric]')!, { target: { value: '2027' } });
    fireEvent.click(btn(c, sex)); fireEvent.click(btn(c, /看本命/));
    await waitFor(() => expect(text(c)).toContain('2027年'));
    return c;
  };
  it('海外出生、夜里出生：属相按换成北京时间的那一刻算（立春是一刻）；农历生年照填的那天查，不换北京时间（D-0047 第 54 条；手算对过）', async () => {
    // 1984 年立春在北京时间 2 月 4 日 23:18：夜里 23:10 生的还是癸亥（猪），23:30 生的是甲子（鼠）
    expect(birthGz('1984-02-04', '23:10')).toBe('癸亥'); expect(birthGz('1984-02-04', '23:30')).toBe('甲子');
    expect(birthGz(...toBeijing('1984-02-04', '10:30', 'America/New_York'))).toBe('甲子'); // 纽约上午 10:30 是北京 23:30
    // 纽约 1985-02-19 中午生的男士：当地那天是甲子年腊月三十，家里记的农历生日就是这天——2027 年虚岁 44，《玉匣记》男 44 岁值太阴；属相按北京 2 月 20 日 01:00（立春已过）属牛
    expect(toBeijing('1985-02-19', '12:00', 'America/New_York')).toEqual(['1985-02-20', '01:00']);
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, sex: '男', nanName: '甲先生', birth: '1985-02-19', time: '12:00', tz: 'America/New_York' }] }));
    const { container: c } = render(<BenmingTool />);
    fireEvent.change(c.querySelector('input[inputmode=numeric]')!, { target: { value: '2027' } }); fireEvent.click(btn(c, /看本命/));
    await waitFor(() => expect(text(c)).toContain('2027年'));
    expect(text(c)).toMatch(/虚岁 44（农历生年照填的出生那天查，不换成北京时间），男命值「太阴」/); expect(text(c)).toContain('属牛'); expect(text(c)).toContain('平常按正月初一算是属鼠');
    setDate(c, '1985-02-18'); setDate(c, '1985-02-19'); fireEvent.click(btn(c, /^男$/)); fireEvent.click(btn(c, /看本命/)); // 改掉再手填同一天：照「我家」里这一位的时刻、出生地，和点他带进来一样（盲审七 y28f-1）
    await waitFor(() => expect(text(c)).toMatch(/虚岁 44（农历生年照填的出生那天查，不换成北京时间），男命值「太阴」/));
    expect(text(c)).toContain('平常按正月初一算是属鼠');
  });
  it('金星那句贴着原文说「肚腹」，原话点得开；水星同样（D-0047 第 2 条）', async () => {
    const wen = root('../../docs/sources/data/B018-huikan-wen.txt').replace(/\s/g, '');
    const fan: Record<string, string> = { 贵: '貴', 见: '見', 进: '進', 灾: '災', 远: '遠', 财: '財', 无: '無', 难: '難', 禄: '祿' };
    const asPrinted = (s: string) => s.replace(/[，。；]/g, '').replace(/./g, (c) => fan[c] ?? c);
    expect(wen).toContain(asPrinted(STARS.金星.yuan!)); // 貴人見喜添人進口婚姻嫁娶恐有肚腹之災
    expect(wen).toContain(asPrinted(STARS.水星.yuan!).replace('無災難', '無灾難')); // 刻本这一处「灾」不作「災」
    // 三十三批 r24h-6：看感情的人不该得一句肚子的病——挪到「想结婚的」那行
    for (const s of ['男', '女']) expect(Object.fromEntries(lifeOf('金星', s)).感情).toBeUndefined();
    expect(WED_NOTE.金星).toContain('肚腹'); expect(WED_NOTE.金星).not.toContain('肠胃');
    expect(STARS.金星.say + STARS.金星.nv).not.toContain('肠胃');
    const t = text(await run('1997-06-01', /^男$/)); // 2027 年虚岁 31，男命值金星
    expect(t).toMatch(/想结婚的可以办，挑好日子就行.*；书上说这年有贵人、添人口，办婚事的顺带留心肚腹；避开下面几天/); expect(t).not.toContain('老书没说'); expect(t).toContain('原话：「贵人见喜，添人进口，婚姻嫁娶恐有肚腹之灾」。');
    cleanup();
    expect(text(await run('1998-06-01', /^男$/))).toContain('原话：「男子福禄至，女子口舌侵。名曰福禄星，大人见喜，远行有财，添人进口；女人不利，无灾难，不宜渡河」。');
    cleanup();
    expect(text(await run('1996-06-15', /^男$/))).not.toContain('原话：'); // 别的星原话里有吓人的字，不上页面
  });
  it('页面跟着说：水星男有「钱」那一行，不再说钱书里没提到', async () => {
    const t = text(await run('1998-06-01', /^男$/));
    expect(t).toContain('钱：出远门有财'); expect(t).not.toContain('老书没说');
  });
  it('孩子不提「结婚」；大人照旧', async () => {
    const kid = text(await run('2020-03-01', /^男$/));
    expect(kid).toContain('搬家、动工避开'); expect(kid).not.toMatch(/结婚避开|结婚这类大事/);
    cleanup();
    expect(text(await run('1996-06-15', /^男$/))).toContain('搬家、动工、结婚避开');
  });
  it('孩子、八十以上的老人：「这一年怎么过」不说办婚事、怀孕；折叠里引书的话照留，也不叠两个「书上」', async () => {
    const kid = text(await run('2015-09-10', /^男$/)); // 2027 年虚岁 13，男命值金星
    expect(kid).toContain('读书、和同学：有人肯帮，也少和人闹别扭'); expect(kid).not.toMatch(/工作：|感情：|钱：/);
    expect(kid).toContain('原话：「贵人见喜，添人进口」。'); expect(kid).not.toMatch(/婚姻|嫁娶|肚腹/);
    cleanup();
    const girl = text(await run('2013-06-01', /^女$/)); // 虚岁 15，女命值罗睺
    expect(girl).toContain('身体：留心眼睛'); expect(girl).not.toContain('身体：留心眼睛；有身孕'); expect(girl).not.toContain('书上说：书上');
    expect(girl).toMatch(/女命值「罗睺[^」]*」。书上叫「口舌星」/);
    cleanup();
    expect(text(await run('1941-06-01', /^女$/))).not.toContain('有身孕'); // 虚岁 87，同是罗睺
    cleanup();
    const grown = text(await run('1995-06-01', /^女$/)); expect(grown).toContain('身体：留心眼睛'); expect(grown).not.toMatch(/有身孕|生养/); // 盲审七 y56f-3：大人也不说怀孕的话
    cleanup();
    expect(text(await run('1996-06-15', /^男$/))).toMatch(/男命值「[^」]+」。书上说：/); // 白话里没有「书上」的，照旧带「书上说：」
  });
  it('全年要小心的日子：每种一个小标题，说明和日期分开', async () => {
    const c = await run('1996-06-15', /^男$/);
    const hs = [...c.querySelectorAll('.dj-more2-body h4')].map((h) => h.textContent);
    expect(hs).toEqual(expect.arrayContaining(['丙子日（本命日）', '丙午日（天比地冲）', '壬午日（天克地冲）', '庚午日（天克地冲）']));
  });
  it('两张逐月表首列都不折行；「更要避开」不占一列（多是「—」），写成一句月份；超大字五列也放得下', async () => {
    const c = await run('1997-06-01', /^男$/);
    const ts = [...c.querySelectorAll('.dj-result .dj-table')]; expect(ts).toHaveLength(2); ts.forEach((t) => expect(t.className).toContain('is-short1'));
    expect([...ts[0].querySelectorAll('th')].map((x) => x.textContent)).toEqual(['月份', '这个月别修']);
    expect(text(c)).toMatch(/更要避开的月份（《永吉通书》）：/);
    expect(root('src/ui/dianji/tools/Benming.css')).toContain("html[data-fs='3'] .app .bm-result .dj-table :is(th, td) { padding-inline: 5px; }");
    expect(c.querySelector('details.dj-about > summary .tw')).toBeNull(); // 填了生日就没有「只填出生年」那格
  });
  it('月份下的小字是黑体；日历按钮离上面的小字有间距', () => {
    const css = root('src/ui/dianji/tools/Benming.css');
    expect(css).toMatch(/\.bm-result \.dj-table td small \{ font: 400 var\(--fs-xs\)\/1\.6 var\(--sn\)/); expect(css).toMatch(/dd \.add-cal \{ margin-top: 8px; \}/);
  });
});

describe('文昌位与考试', () => {
  const run = async (birth: string, exam?: string) => {
    const { container: c } = render(<WenchangTool />);
    setDate(c, birth); setDate(c, exam ?? '', 1); // 草稿会带着上一条的考试日子，没填的明着清掉
    fireEvent.click(btn(c, /看文昌/));
    await waitFor(() => expect(text(c)).toContain('文昌位：'));
    return text(c);
  };
  it('「我家」里海外出生的大人：生年按换成北京时间以后的，和本命、今日页同一个（纽约 1984-02-04 10:30 是北京 23:30，立春 23:18 已过）', async () => {
    expect(root('src/ui/dianji/tools/WenchangTool.tsx')).toMatch(/yearGz\(\.\.\.toBeijing\(f\.birth, f\.time, f\.tz\)\)/); expect(root('src/ui/dianji/tools/WenchangTool.tsx')).not.toMatch(/bjOf/); // 照表上的时刻、出生地换成北京时间（家里人的由 bornOf 带进来），和 gzFor 同一个结果
    expect(mainZhi(wenchang('甲子', '2026-12-24')).zhi).toBe('巳'); expect(mainZhi(wenchang('癸亥', '2026-12-24')).zhi).toBe('卯');
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, sex: '男', nanName: '甲先生', birth: '1984-02-04', time: '10:30', tz: 'America/New_York' }] }));
    const { container: c } = render(<WenchangTool />);
    setDate(c, '', 1); fireEvent.click(btn(c, /看文昌/));
    await waitFor(() => expect(text(c)).toContain('文昌位：'));
    expect(text(c)).toContain('罗盘上叫「巳」位');
  });
  it('分享、复制的字跟页面走：填了考试那天的只答那一天；没填的列文昌日，只宜一样的带上「宜…」', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s: string) => { copied.push(s); } } });
    await run('2004-06-01', '2027-01-15');
    fireEvent.click(btn(document.body, /复制文字/));
    await waitFor(() => expect(copied.length).toBe(1));
    expect(copied[0]).toContain('考试那天：2027年1月15日（周五）也算文昌日'); expect(copied[0]).not.toContain('文昌日：');
    cleanup(); fake.ruxue = '吉'; fake.often = '平'; // 白天有能用的时辰
    await run('2004-06-01');
    await waitFor(() => expect(text(document.body)).toMatch(/拜师、开课的日子(\d+年)?\d+月\d+日/));
    fireEvent.click(btn(document.body, /复制文字/));
    await waitFor(() => expect(copied.length).toBe(2));
    expect(copied[1]).toMatch(/拜师、开课：(\d+年)?\d+月\d+日/);
  });
  it('考试那天逢另一说的文昌支（甲年生逢午日，《永宁通书》也算）：说「也算文昌日」', async () => {
    const t = await run('2004-06-01', '2027-01-15');
    expect(t).toContain('2027年1月15日（周五）也算文昌日'); expect(t).toContain('按《永宁通书》的说法，逢「午」也是文昌日'); expect(t).not.toContain('不是文昌日');
    cleanup();
    // D-0047 第 3 条：《协纪》丙→巳是按当年天干排的，不拿丙年生的人去套；逢巳日不说「也是文昌日」
    const t2 = await run('1996-06-15', '2027-06-07');
    expect(t2).toContain('2027年6月7日（周一）不是文昌日'); expect(t2).not.toContain('也是文昌日');
    expect(t2).toContain('考试那年（丁未年）：《协纪辨方书》排在午位（正南），《鳌头通书》《永吉通书》《选择求真》排在酉位（正西）。这几部是按当年的天干排');
    cleanup();
    expect(await run('1996-06-15', '2027-06-10')).toContain('2027年6月10日（周四）正是文昌日'); // 丙年生逢申日
  });
  it('各书的表按各书自己的排法用，不借（D-0047 第 3 条）：每部一正一反，原文在库里', () => {
    expect(root('../../docs/knowledge/zeri/B012-永宁通书-天集.md')).toContain('甲乙生人修屋用巳午方向，或用巳午日时');
    expect(root('../../docs/knowledge/zeri/B007/35-卷三十五-附录.md')).toContain('以上年神皆从岁干起例');
    const qz = root('../../docs/knowledge/zeri/B014-选择求真-j67-神煞义例.md');
    expect(qz).toContain('假如甲子年生命，以巳为文昌'); expect(qz).toContain('乙丑太岁文昌在午'); expect(qz).toContain('凡文昌文曲到山到方向');
    expect(root('../../docs/sources/data/B013-v6a-shanxiang.json')).toMatch(/年家吉星續表[^"]*": \{[\s\S]{0,200}?"文昌貴人"|"文昌貴人"/);
    expect(root('../../docs/sources/data/B078-j01-03.txt')).toContain('修科甲贵人法·年干吉方');
    expect(root('../../docs/knowledge/zeri/B078-永吉通书.md')).toContain('并年月科名、科甲、文昌、文魁、催官、荐元并临其方而课');
    const w = (gz: string, exam?: string) => wenchang(gz, '2026-12-24', exam);
    const yearOf = (x: Wenchang) => Object.fromEntries(x.year.wenchang.flatMap((g) => g.books.map((b) => [b, g.zhis])));
    // 《永宁》按生年、说到日子：丙年生逢申日是文昌日；逢巳日不是
    expect(w('丙子', '2027-06-10').exam!.books).toEqual(['《永宁通书》']);
    expect(w('丙子', '2027-06-07').exam!.books).toEqual([]);
    // 《协纪》按当年：丁未年在午、丙午年在巳；不进按生年的那一组
    expect(yearOf(w('丙子', '2027-06-07'))['《协纪辨方书》']).toBe('午');
    expect(yearOf(w('丙子'))['《协纪辨方书》']).toBe('巳');
    expect(w('丙子').wenchang).toEqual([{ zhis: '申', books: ['《永宁通书》', '《选择求真》'] }]);
    // 《鳌头》《永吉》按当年：辛亥年（2031）在戌；辛年生的人文昌位是子，不出戌
    const xin = w('辛未', '2031-06-01');
    expect(yearOf(xin)).toMatchObject({ '《鳌头通书》': '戌', '《永吉通书》': '戌', '《选择求真》': '子', '《协纪辨方书》': '子' });
    expect(mainZhi(xin)).toMatchObject({ zhi: '子', others: [] });
    // 《选择求真》两样都取：书例甲子年生命文昌在巳；乙丑太岁（2045）文昌在午
    expect(w('甲子').wenchang.find((x) => x.books.includes('《选择求真》'))!.zhis).toBe('巳');
    expect(yearOf(w('甲子', '2045-06-01'))['《选择求真》']).toBe('午');
    expect(mainZhi(w('甲子'))).toMatchObject({ zhi: '巳', others: [{ zhi: '午', books: ['《永宁通书》'] }] });
    // 当年按立春换：2027-02-03 还是丙午年，2027-02-04 起丁未年
    expect(w('丙子', '2027-02-03').year.gz).toBe('丙午'); expect(w('丙子', '2027-02-04').year.gz).toBe('丁未');
  });
  it('各书用法不同、科名山书上没列是哪几座，照登记的依据写明', async () => {
    expect(root('../../docs/sources/tools/wenchang.md')).toMatch(/只有《永宁》明说按「生人年干」[\s\S]*书上没列是哪几座/);
    const t = await run('1996-06-15');
    expect(t).toContain('《永宁通书》：申位（西南偏西）。书上说修屋用这一方，或用这一支的日子、时辰。'); expect(t).toContain('《选择求真》：也按出生那年，取「申」');
    expect(t).toContain('今年（丙午年）：《协纪辨方书》排在巳位（东南偏南），《鳌头通书》《永吉通书》《选择求真》排在申位（西南偏西）。');
    expect(t).toContain('书上没说拿来挑日子'); expect(t).not.toContain('借来对照'); expect(t).toContain('就是科名山');
  });
  it('孩子的宿曜不提婚事，大人照旧', () => {
    expect(settle('友', () => '吉', true).yi).toBe('交朋友、聚会请客'); expect(settle('友', () => '吉').yi).toContain('谈婚事');
    expect(settle('坏', () => '凶', true).bu).not.toContain('婚');
  });
  it('书桌那句不写「西南偏西边」', async () => {
    const t = await run('1996-06-15');
    expect(t).toContain('用手机指南针找到西南偏西，书桌放在那一边。'); expect(t).not.toMatch(/偏[东南西北]边/);
  });
  it('「看谁」标签在上，同本命「看谁」', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1991-08-20', kids: [{ name: '小明', birth: '2015-09-10' }] }] }));
    const { container: c } = render(<WenchangTool />);
    const g = c.querySelector('[role=group][aria-labelledby=wc-who]')!;
    expect(g.className).toContain('sd-pick'); expect(g.querySelector('#wc-who')!.textContent).toBe('看谁');
    expect([...g.querySelectorAll('button')].map((b) => b.textContent)).toContain('小明');
  });
});

describe('公共件的几处最小改动', () => {
  it('折叠里的表单栏（宿曜「对方生日」）不被出处那条旧规则染成金色小字', () => {
    // 合主线后：那条旧规则（.dj-about span → 金色小字）主线整条删了，比本组原来往 :not() 里加两个类更干净；这里只守着它别再回来
    expect(root('src/dianji.css')).not.toMatch(/\.dj-about span[^{]*\{[^}]*var\(--jin\)/);
  });
  it('「存进我家」那几颗按钮不再另用小一号的字；「怎么称呼」套上表单的样子', () => {
    expect(root('src/ui/dianji/toolResults.css')).not.toMatch(/\.dj-save \.dj-share > button \{[^}]*font-size/);
    expect(root('src/ui/dianji/SaveTa.tsx')).toContain('<div className="pro-form"><label>怎么称呼（选填）');
  });
});
