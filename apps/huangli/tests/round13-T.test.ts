/** 第十三轮 T 组：四格、首句、顺不顺、宜栏次序，连看 60 天。生日全是虚构的。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leafAnswer, oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { FOR_ME_EVENTS, bestDay, forMe, forMeCard, mostSlow, openDays, shortSay, wordsLine, type ForMe, type Now, type Tiers } from '../src/domain/forMe';
import { GAY, homeSay, homeTip, homeYi, shopDay, type Home } from '../src/domain/homeSay';
import { plainTip } from '../src/domain/dayTip';
import { mineDays, nice } from '../src/domain/digest';
import { yiOrder } from '../src/domain/plain';
import { shunSays, type Shuns } from '../src/domain/shun';
import { dayLead } from './lead-help';

const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const FROM = '2026-12-22', N = 60;
const DAYS = Array.from({ length: N }, (_, i) => plus(FROM, i));
const BIRTHS = ['2003-07-09', '1995-03-15', '1998-04-09', '1990-11-30', '2000-01-01', '1987-06-18', '2005-09-23', '1993-02-07', '1996-08-08', '2008-02-29'];
const TIERS: Tiers[] = DAYS.map((d) => Object.fromEntries(oftenOf(d, 1, FOR_ME_EVENTS.map((e) => ({ e }))).days[0].tiers.map((t, k) => [FOR_ME_EVENTS[k], t.tier])));
const run = (b: string, h: Now | ((d: string) => Now) = {}) => DAYS.map((d, i) => forMe(b, d, TIERS[i], typeof h === 'function' ? h(d) : h)!);
const ALL = BIRTHS.map((b) => run(b));

/** 14 天内又见到的同一句：「人｜格｜句｜哪两天」。 */
const again = (all: ForMe[][]) => all.flatMap((days) => [0, 1, 2, 3].flatMap((k) => {
  const last = new Map<string, number>();
  return days.flatMap((f, i) => { const s = shortSay(f.items[k].say), j = last.get(s); last.set(s, i); return j !== undefined && i - j < 14 ? [`${f.birth} ${f.items[k].kind} ${s} ${days[j].date} ${f.date}`] : []; });
}));

describe('四格的短句（N04-9）', () => {
  it('同一句 14 天内不重：平常、开店、怀孕、坐月子都一样', () => {
    expect(again(ALL)).toEqual([]);
    for (const h of [{ shop: true }, { open: true }, { preg: true }, { yue: true }, { mourn: true }, { not: [] }] as Now[]) expect(again(BIRTHS.slice(0, 5).map((b) => run(b, h))), JSON.stringify(h)).toEqual([]);
  });
  it('两位新人同一天同一格不撞句', () => {
    const hit = BIRTHS.flatMap((a, i) => BIRTHS.slice(i + 1).flatMap((b) => { const x = ALL[i], y = run(b, (d) => ({ not: x[DAYS.indexOf(d)].items.map((v) => shortSay(v.say)) })); return x.flatMap((f, n) => f.items.flatMap((it, k) => (shortSay(it.say) === shortSay(y[n].items[k].say) ? [`${a} ${b} ${f.date} ${shortSay(it.say)}`] : []))); }));
    expect(hit).toEqual([]);
  });
  it('早上、白天不叫人睡觉、回家；没有敲鼓练鼓', () => {
    for (const f of ALL.flat()) for (const x of f.items) expect(x.say).not.toMatch(/睡|回家|早点歇|早点休息|鼓|唱歌|练琴|乐器/);
  });
  it('开店的不说上班、领导；忌日前后不说新衣、热闹', () => {
    for (const f of BIRTHS.flatMap((b) => run(b, { shop: true }))) for (const x of f.items) expect(x.say).not.toMatch(/上班|下班|加班|领导|上级|报销/);
    for (const f of BIRTHS.flatMap((b) => run(b, { mourn: true }))) for (const x of f.items) expect(x.say).not.toMatch(GAY);
  });
});

describe('冲本人的日子只有一个说法（N03-13、L02-H）', () => {
  it('四格不写顺，往后几天、最顺的一天都不挑它', () => {
    let n = 0;
    for (const days of ALL) {
      for (const f of days.filter((x) => x.chong)) { n++; expect(f.items.map((x) => x.word), f.date).not.toContain('顺'); expect(wordsLine(f)).not.toMatch(/顺/); }
      const no = days.filter((x) => x.chong).map((x) => x.date);
      for (const k of ['ren', 'shi', 'qian', 'men'] as const) expect(openDays(days, k).filter((d) => no.includes(d))).toEqual([]);
      expect(no).not.toContain(bestDay(days)?.date);
    }
    expect(n).toBeGreaterThan(30);
  });
});

describe('定好的那天（N01-9、N01-15）', () => {
  it.each([['入职', 'shangren'], ['考试', 'kaoshi'], ['面试', 'kaoshi'], ['近视手术', 'qiuyi'], ['搬家', 'banjia'], ['开业', 'kaiye'], ['领证', 'jiaqu'], ['出远门', 'chuxing'], ['签约', 'qiyue']] as const)('%s当天，四格没有一格说缓、说反话', (name, event) => {
    for (const f of BIRTHS.flatMap((b) => run(b, { fix: { name, event } }))) for (const x of f.items) {
      expect(x.word).not.toBe('缓一缓');
      expect(x.say).not.toMatch(/回家|不凑热闹|改天|隔天|缓|不急着|少跑|别跑|两种说法/);
    }
    const h: Home = { days: [{ name, date: FROM, event }] };
    expect(homeSay(h, FROM, '今天')!.s).toMatch(new RegExp(event === 'qiuyi' ? '今天有件你记下的事' /* 首页不写名字（二十九批） */ : `今天是${name}的日子`));
    expect(homeSay(h, FROM, '今天')!.s).not.toMatch(/顺顺利利|歇/); // N02-9
  });
});

const leaf = DAYS.map((d) => leafAnswer(d));
const leads = (h?: Home, me?: string) => leaf.map((f, i) => ({ d: DAYS[i], s: dayLead(f, { me, home: h }) }));
describe('首句 60 天', () => {
  it('不叫人睡觉、回家；歇着的话一周最多一回', () => {
    const xs = leads();
    for (const x of xs) expect(x.s, x.d).not.toMatch(/早点休息|早点睡|回家歇|睡一觉|补觉/);
    const rest = xs.filter((x) => /歇一歇|歇会儿|躺/.test(x.s)).map((x) => DAYS.indexOf(x.d));
    rest.forEach((n, i) => i && expect(n - rest[i - 1]).toBeGreaterThanOrEqual(7));
  });
  it('大事不宜、却宜理发请客出行的日子，先说宜什么，和每天一句对得上（N09-新2）', () => {
    const dg = new Map(digestOf(FROM, N).map((x) => [x.d, x]));
    let n = 0;
    for (const x of leads()) { const yi = nice(dg.get(x.d)!.yi); if (yi.length && /大事(多半|别|最好|另挑)/.test(x.s) && !/^今天冲/.test(x.s)) { n++; expect(x.s.split(/。|大事/)[0], x.d).toContain(yi[0]); } }
    expect(n).toBeGreaterThan(0);
  });
  it('开过店的：三天里至少一天说店里的事，不说上班；冲本人那天也一样（L06-C）', () => {
    const h: Home = { days: [], shop: '2026-12-01' };
    const own = leads(h).map((x) => /店|货|账|客|招牌|排班|进价|积货|帮手|评价|活动/.test(x.s));
    own.forEach((_, i) => { if (i > 1 && !/2027-02-0[5-9]|2027-02-1/.test(DAYS[i]) /* 除夕到初三只说过年的事 */) expect(own.slice(i - 2, i + 1), DAYS[i]).toContain(true); });
    const said = DAYS.filter((d) => shopDay(h, d)).map((d) => homeTip(h, d, '', plainTip(d, '')).s);
    said.forEach((s, i) => expect(said.slice(Math.max(0, i - 9), i), s).not.toContain(s)); // 隔天一句，十句＝二十天
    // 首句和提醒、小组件同一件
    const days = mineDays(digestOf(FROM, N), () => undefined, h);
    for (const x of leads(h)) if (shopDay(h, x.d) && !/2027-02-0[5-8]/.test(x.d)) expect(x.s).toContain(days.find((v) => v.d === x.d)!.p.t);
  });
  it('准备单勾掉的不再叫他办（L06-H）', () => {
    const base: Home = { days: [], open: '2027-06-01' };
    const all = (h: Home) => DAYS.concat(Array.from({ length: 60 }, (_, i) => plus(FROM, N + i))).map((d) => homeTip(h, d, '', plainTip(d, '')).s).join();
    expect(all(base)).toMatch(/执照/);
    expect(all({ ...base, did: ['营业执照、许可证办下来', '招牌装好'] })).not.toMatch(/执照|招牌字/);
  });
  it('忌日前后不说新衣、逛街、玩乐，宜里没有请客（19-E、19-H）', () => {
    const h: Home = { days: [], mourn: () => true };
    for (const x of leads(h)) { expect(x.s, x.d).not.toMatch(GAY); expect(x.s, x.d).not.toMatch(/钓鱼|拍照|约人吃饭|请客|宴客/); }
    expect(homeYi(h, FROM, ['宴客开席', '理发'])).toEqual(['理发']);
  });
  it('怀着的不叫泡脚、搬柜子；坐月子不说上班、出门（L05-I、L05-G）', () => {
    for (const x of leads({ days: [], preg: () => true })) expect(x.s, x.d).not.toMatch(/泡脚|柜|钉/);
    for (const x of leads({ days: [], yue: () => true })) expect(x.s, x.d).not.toMatch(/上班|出门|冲你/);
  });
});

describe('宜栏次序（19-B、L01-3）', () => {
  it('平常人会办的在前，冷门的在后，一件不少', () => {
    const xs = ['穿耳洞', '剃胎头', '修厨房', '认亲结拜', '搬家入宅', '签约交易', '出行远行', '宴客开席', '理发剃头', '祭祀拜神'];
    const o = yiOrder(xs, true);
    expect(o.slice(0, 6)).toEqual(['祭祀拜神', '理发剃头', '宴客开席', '出行远行', '签约交易', '搬家入宅']);
    expect([...o].sort()).toEqual([...xs].sort());
  });
});

describe('发出去的图（N11-新2）', () => {
  it('三样都缓的那天写怎么过，不写不行', () => {
    const f = ALL.flat().find((x) => mostSlow(x))!;
    const c = forMeCard(f);
    expect(c.big).toBe('慢慢来'); // 发出去的不写「今天」（N25g-1）
    expect(c.lines.join()).not.toMatch(/缓一缓/);
  });
});

describe('准不准（N08-15）', () => {
  const make = (xs: [v: 1 | 0 | -1, f?: string, c?: string, j?: boolean][]): Shuns => Object.fromEntries(xs.map(([v, f, c, j], i) => [plus('2026-12-22', i), { v, ...(f ? { f } : {}), ...(c ? { c } : {}), ...(j === undefined ? {} : { j }) }]));
  const rep = <T,>(n: number, x: T): T[] => Array.from({ length: n }, () => x);
  it('有一边少于 5 天：只说天数还少、差几天，不下判语', () => {
    const s = shunSays(make([...rep(1, [1, '2111'] as [1, string]), ...rep(2, [0, '2111'] as [0, string]), ...rep(9, [1, '1111'] as [1, string]), ...rep(7, [0, '1111'] as [0, string])])).join('');
    expect(s).toMatch(/说见面顺的 3 天，你顺了 1 天；别的日子 16 天，你顺了 9 天/);
    expect(s).toMatch(/天数还少，再记几天：说见面顺的日子还差 2 天。/);
    expect(s).not.toMatch(/差不多|挺准|反过来/);
  });
  it('话和数对得上', () => {
    const say = (a: number, b: number) => shunSays(make([...rep(a, [1, '2111'] as [1, string]), ...rep(10 - a, [0, '2111'] as [0, string]), ...rep(b, [1, '1111'] as [1, string]), ...rep(10 - b, [0, '1111'] as [0, string])])).join('');
    expect(say(8, 3)).toMatch(/挺准/); expect(say(6, 4)).toMatch(/大致对得上/); expect(say(5, 5)).toMatch(/差不多/); expect(say(3, 6)).toMatch(/反过来/);
  });
  it('没填生日的按黄历说的吉利比；冲本人的那天不算说了吉利', () => {
    const s = shunSays(make([...rep(6, [1, undefined, '未', true] as [1, undefined, string, boolean]), ...rep(9, [0, undefined, '子', false] as [0, undefined, string, boolean])]), '未').join('');
    expect(s).toMatch(/对不出准不准/); // L02-L
  });
});

describe('看得清', () => {
  const css = ['app.css', 'redesign.css', 'ui/r10-today.css'].map((f) => readFileSync(resolve(__dirname, '../src', f), 'utf8')).join('\n');
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const ji = [...css.matchAll(/--ji: (#[0-9a-f]{6})/g)].map((m) => m[1]);
  it('时辰盘「现在」是大吉的那格、月历今天是上吉的那格，都是浅字压深绿（L01-H、r02-H）', () => {
    expect(css).toMatch(/li:is\(\[data-lv='大吉'\], \[data-lv='大凶'\]\):not\(\.is-off\) \.zl-ok \{ color: var\(--on-ji\); \}/);
    // 深色下这两格是暗底，--on-ji 是深字，要换回浅字
    expect(css).toMatch(/prefers-color-scheme: dark\) \{ \.app \.zl-clock li:is\(\[data-lv='大吉'\], \[data-lv='大凶'\]\):not\(\.is-off\) \.zl-ok \{ color: var\(--mo\); \}/);
    expect(css).toMatch(/\.alm-cell\.lv-top :is\(b, small\) \{ color: var\(--on-ji\); \}/);
    expect(ratio('#fffaf0', ji[0])).toBeGreaterThan(4.5);
  });
});
