/**
 * 「今天顺不顺」（D-0043 第三节）：一天点一下，攒起来看黄历说的和自己过的对不对得上。
 * 只数数、照实说，不说「因为」，不改吉凶。记的时候把那天黄历怎么说一起存下，以后不重算。
 */
/** v 顺 1、平常 0、不顺 -1；j 黄历那天是不是吉利的一天；c 那天冲的地支；f 那天四格的词（和人、办事、花钱、出门，2 顺 1 照常 0 缓）；b 那天黄历说不宜的，照首页写（大事都不宜、逢杨公忌），看过没有是空串；n 自己写的一句。 */
export interface Shun { v: 1 | 0 | -1; j?: boolean; c?: string; f?: string; b?: string; n?: string }
export const cellCode = (items: { word: string }[]) => items.map((x) => (x.word === '顺' ? 2 : x.word === '缓一缓' ? 0 : 1)).join('');
export type Shuns = Record<string, Shun>;
export const SHUN_WORD = { 1: '顺', 0: '平常', [-1]: '不顺' } as Record<number, string>;
/** 满几天先给一句、给对照、说准不准（D-0042 第八节）；写一句最多几个字；最多留几天（两年多）；SIDE：两类各满几天才说准不准（N08-15）。 */
export const FIRST = 3, HALF = 7, ENOUGH = 14, SIDE = 5, NOTE_MAX = 40, KEEP_DAYS = 800;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 存下来的、别处拿回来的，逐条核过才认。 */
export function cleanShuns(x: unknown): Shuns {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = Object.entries(x as Record<string, unknown>).flatMap(([d, s]): [string, Shun][] => {
    const { v, j, c, f, b, n } = (s ?? {}) as Record<string, unknown>;
    if (!DAY.test(d) || (v !== 1 && v !== 0 && v !== -1)) return [];
    return [[d, { v, ...(typeof j === 'boolean' ? { j } : {}), ...(typeof c === 'string' && /^[子丑寅卯辰巳午未申酉戌亥]$/.test(c) ? { c } : {}), ...(typeof f === 'string' && /^[012]{4}$/.test(f) ? { f } : {}), ...(typeof b === 'string' && /^[\u4e00-\u9fa5]{0,8}$/.test(b) ? { b } : {}), ...(typeof n === 'string' && n.trim() ? { n: n.trim().slice(0, NOTE_MAX) } : {}) }]];
  });
  return Object.fromEntries(ok.sort(([a], [b]) => a.localeCompare(b)).slice(-KEEP_DAYS));
}
/** 问哪天：下午五点以前问昨天，以后问今天。23 点以后还是问今天（按日历日，不按子时换日）。 */
export const askDay = (today: string, hour: number) => (hour >= 17 ? today : new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10));

const count = (xs: Shun[], v: number) => xs.filter((x) => x.v === v).length;
/** 分成两边比：说了话的那几天（顺，或缓）和别的日子。good：说的是好话。 */
interface Side { name: string; good: boolean; on: Shun[]; off: Shun[] }
const CELL = ['见面', '办事', '花钱', '出门'];
/**
 * 拿他每天看的比（N08-15）：填了生日的比「今天对你」四格，哪一格两边的天数最匀比哪一格；没填的比黄历说没说吉利。
 * 冲本人的日子那天写的是「冲你，大事另挑」，不算说了吉利（L02-H）。
 */
function sideOf(xs: Shun[], zhi: string): Side | undefined {
  const cells = xs.filter((x) => x.f);
  const cut = (from: Shun[], name: string, good: boolean, is: (x: Shun) => boolean): Side => ({ name, good, on: from.filter(is), off: from.filter((x) => !is(x)) });
  const side = (all: Side[]) => all.filter((s) => s.on.length).sort((a, b) => least(b) - least(a))[0];
  const least = (s: Side) => Math.min(s.on.length, s.off.length);
  // 四格都写照常的，退回去比黄历说没说吉利（L02-L：记满 7 天，一句对账都没有）
  const four = () => side(CELL.flatMap((n, i) => [cut(cells, `说${n}顺的`, true, (x) => x.f![i] === '2'), cut(cells, `说${n}缓一缓的`, false, (x) => x.f![i] === '0')]));
  const day = () => side([cut(xs.filter((x) => x.j !== undefined), '黄历说吉利的', true, (x) => !!x.j && !(zhi && x.c === zhi))]);
  // 头三天里有一天还没填生日，也拿有四格的那两天说（L02g-1：说「没说哪天特别好」，紧接着列两天见面顺）
  return cells.length >= Math.min(xs.length, FIRST) ? four() ?? day() : day() ?? four();
}
/** 「说见面顺的」前面补上是谁说的（N31-6）。 */
const full = (name: string) => (name.startsWith('黄历') ? name : `黄历${name}`);
/** 点进去看什么：标题跟着里头那句走（L02-L）。 */
export function shunTitle(all: Shuns, zhi = ''): string {
  const xs = Object.values(all), s = sideOf(xs, zhi);
  if (xs.length < FIRST) return `满 ${FIRST} 天先看一眼`;
  if (!s) return '看你的规律';
  return xs.length >= ENOUGH && Math.min(s.on.length, s.off.length) >= SIDE ? '看黄历说的准不准' : `${full(s.name)}那几天，你过得怎样`;
}
/** 自己的规律，一句一条。zhi：本人属相的地支，不知道就不说冲。 */
export function shunSays(all: Shuns, zhi = ''): string[] {
  const xs = Object.values(all), n = xs.length;
  if (!n) return [];
  const gap = (s: Side) => (count(s.on, 1) / s.on.length - count(s.off, 1) / s.off.length) * (s.good ? 1 : -1);
  const more = n < FIRST ? `再记 ${FIRST - n} 天，先给你看一眼。` : n < HALF ? `再记 ${HALF - n} 天，和黄历说的对一对。` : n < ENOUGH ? `天数还少，准不准先不下结论，记到 ${ENOUGH} 天再对一次。` : '';
  if (n < FIRST) return [`记了 ${n} 天。${more}`];
  const out = [`记了 ${n} 天：${[1, 0, -1].map((v) => `${SHUN_WORD[v]} ${count(xs, v)} 天`).join('，')}。`];
  const s = sideOf(xs, zhi);
  const lack = SIDE - Math.min(s?.on.length ?? 0, s?.off.length ?? 0);
  const bad = xs.filter((x) => x.b);
  if (!s) { if (!bad.length) out.push(n >= HALF ? '这些天黄历没说哪天特别顺、哪天特别缓，对不出准不准。' : '这几天黄历没说哪天特别好。'); }
  else if (n >= HALF || count(s.on, 1)) /* 才记几天、一天没顺的，不念「顺了 0 天」（N31-6） */ out.push(`${n >= HALF && n < ENOUGH && s.on.length > 1 && s.off.length > 1 ? ((d) => (d >= 0.3 ? '目前看，对得上一些：' : d > -0.3 ? '目前还看不出差别：' : '目前看，和说的不太一样：'))(gap(s)) : '' /* 先给一句话（L02f-2） */}${full(s.name)} ${s.on.length} 天，你顺了 ${count(s.on, 1)} 天${n >= HALF && s.off.length ? `；别的日子 ${s.off.length} 天，你顺了 ${count(s.off, 1)} 天` : ''}。`);
  if (bad.length) out.push(`黄历说不宜的 ${bad.length} 天，你不顺 ${count(bad, -1)} 天。`); // 大事都不宜、逢杨公忌也是黄历说过的（N34g-4）
  if (n >= ENOUGH && s) {
    if (lack > 0) out.push(`天数还少，再记几天：${s.off.length < s.on.length ? '别的日子' : s.name.replace(/的$/, '的日子')}还差 ${lack} 天。`);
    else {
      // 相差一成半以内才叫差不多（1/3 对 9/16 差两成多，不叫差不多）
      const d = gap(s);
      out.push(d >= 0.3 ? '对得上，对你说得挺准。' : d >= 0.15 ? '大致对得上。' : d > -0.15 ? '两边差不多，说不上准不准。' : '和说的反过来，对你说得不准。');
    }
  }
  const lost = n - (s ? s.on.length + s.off.length : n);
  if (n >= HALF && s && lost > 0) out.push(`另有 ${lost} 天是没填生日时记的，没算进来。`);
  const chong = zhi ? xs.filter((x) => x.c === zhi) : [];
  if (chong.length >= 3) out.push(`冲你属相的 ${chong.length} 天里，不顺的有 ${count(chong, -1)} 天。`);
  const week = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ w, xs: Object.entries(all).filter(([d]) => new Date(`${d}T00:00:00Z`).getUTCDay() === w).map(([, x]) => x) })).filter((x) => x.xs.length >= 4);
  const best = [...week].sort((a, b) => count(b.xs, 1) / b.xs.length - count(a.xs, 1) / a.xs.length)[0];
  if (week.length === 7 && best && count(best.xs, 1) / best.xs.length >= 0.7) out.push(`周${'日一二三四五六'[best.w]}最顺，${best.xs.length} 天里顺 ${count(best.xs, 1)} 天。`);
  if (more && !(n >= HALF && !s)) out.push(more);
  return out;
}
/** 最近几天，一天一行：黄历那天怎么说、你过得怎样（N36-H：等了三天只把自己点的数了一遍）。 */
export function shunRows(all: Shuns, zhi = '', n = 7): { d: string; huang: string; me: string }[] {
  return Object.entries(all).slice(-n).reverse().map(([d, x]) => {
    const f = x.f ? CELL.flatMap((c, i) => (x.f![i] === '1' ? [] : [`${c}${x.f![i] === '2' ? '顺' : '缓一缓'}`])) : [];
    return { d, huang: [zhi && x.c === zhi ? '冲你' : x.j ? '日子吉利' : '', x.b, ...f].filter(Boolean).join('，') || (x.j === undefined && !x.f ? '那天没取到' : '没特别说'), me: SHUN_WORD[x.v] };
  });
}
/** 存成一张图的那个月（r35h）：这个月记满 10 天就是这个月，没满的看上个月；都没满不给。话里说「我」，发出去的是自己。 */
export interface ShunMonth { month: string; days: Shuns; say: string }
export function shunMonth(all: Shuns, today: string, zhi = ''): ShunMonth | undefined {
  const last = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  for (const month of [today.slice(0, 7), last]) {
    const days = Object.fromEntries(Object.entries(all).filter(([d]) => d.startsWith(month))), xs = Object.values(days);
    if (xs.length < 10) continue;
    const s = sideOf(xs, zhi);
    return { month, days, say: s ? `${full(s.name)} ${s.on.length} 天，我顺了 ${count(s.on, 1)} 天` : '' };
  }
}
/** 往年同一天写过的那一句。 */
export function yearsAgo(all: Shuns, today: string): { n: number; note: string } | undefined {
  const x = Object.keys(all).filter((d) => d.slice(5) === today.slice(5) && d < today && all[d].n).pop();
  return x ? { n: Number(today.slice(0, 4)) - Number(x.slice(0, 4)), note: all[x].n! } : undefined;
}
