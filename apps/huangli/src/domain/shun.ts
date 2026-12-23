/**
 * 「今天顺不顺」（D-0043 第三节）：一天点一下，攒起来看黄历说的和自己过的对不对得上。
 * 只数数、照实说，不说「因为」，不改吉凶。记的时候把那天黄历怎么说一起存下，以后不重算。
 */
/** v 顺 1、平常 0、不顺 -1；j 黄历那天是不是吉利的一天；c 那天冲的地支；n 自己写的一句。 */
export interface Shun { v: 1 | 0 | -1; j?: boolean; c?: string; n?: string }
export type Shuns = Record<string, Shun>;
export const SHUN_WORD = { 1: '顺', 0: '平常', [-1]: '不顺' } as Record<number, string>;
/** 满几天先给一句、给对照、说准不准（D-0042 第八节）；写一句最多几个字；最多留几天（两年多）。 */
export const FIRST = 3, HALF = 7, ENOUGH = 14, NOTE_MAX = 40, KEEP_DAYS = 800;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 存下来的、别处拿回来的，逐条核过才认。 */
export function cleanShuns(x: unknown): Shuns {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = Object.entries(x as Record<string, unknown>).flatMap(([d, s]): [string, Shun][] => {
    const { v, j, c, n } = (s ?? {}) as Record<string, unknown>;
    if (!DAY.test(d) || (v !== 1 && v !== 0 && v !== -1)) return [];
    return [[d, { v, ...(typeof j === 'boolean' ? { j } : {}), ...(typeof c === 'string' && /^[子丑寅卯辰巳午未申酉戌亥]$/.test(c) ? { c } : {}), ...(typeof n === 'string' && n.trim() ? { n: n.trim().slice(0, NOTE_MAX) } : {}) }]];
  });
  return Object.fromEntries(ok.sort(([a], [b]) => a.localeCompare(b)).slice(-KEEP_DAYS));
}
/** 问哪天：下午五点以前问昨天，以后问今天。23 点以后还是问今天（按日历日，不按子时换日）。 */
export const askDay = (today: string, hour: number) => (hour >= 17 ? today : new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10));

const count = (xs: Shun[], v: number) => xs.filter((x) => x.v === v).length;
const say = (head: string, xs: Shun[]) => `${head} ${xs.length} 天，顺的有 ${count(xs, 1)} 天`;
/** 吉利（或别的）日子不到三天，比不出多少：改看不顺的那几天黄历说没说吉利，照样给个准话（N08-1：十五天里吉利的才两天）。 */
const few = (xs: Shun[], ji: Shun[]) => { const bad = count(xs, -1), wrong = count(ji, -1); return !bad ? '这些天没有不顺的，黄历说不说吉利都一样过。' : wrong ? `不顺的 ${bad} 天里，黄历说吉利的有 ${wrong} 天，这几天没说准。` : `不顺的 ${bad} 天，黄历一天也没说吉利，这一点说准了。`; };
/** 自己的规律，一句一条。zhi：本人属相的地支，不知道就不说冲。 */
export function shunSays(all: Shuns, zhi = ''): string[] {
  const xs = Object.values(all), n = xs.length;
  if (!n) return [];
  const more = n < FIRST ? `再记 ${FIRST - n} 天，先给你看一眼。` : n < HALF ? `再记 ${HALF - n} 天，和黄历说的对一对。` : n < ENOUGH ? `再记 ${ENOUGH - n} 天，告诉你准不准。` : '';
  if (n < FIRST) return [`记了 ${n} 天。${more}`];
  const out = [`记了 ${n} 天：${[1, 0, -1].map((v) => `${SHUN_WORD[v]} ${count(xs, v)} 天`).join('，')}。`];
  const ji = xs.filter((x) => x.j === true), other = xs.filter((x) => x.j === false);
  if (n < HALF) out.push(count(xs, 1) ? (ji.length ? `顺的 ${count(xs, 1)} 天里，黄历说吉利的有 ${count(ji, 1)} 天。` : '这几天黄历都没说吉利，照样有顺的。') : '这几天没有顺的，往后看看。');
  else if (!ji.length || !other.length) out.push(`${say(ji.length ? '记的这几天黄历都说吉利，一共' : '记的这几天黄历都没说吉利，一共', xs)}。`, ...(n >= ENOUGH ? [few(xs, ji)] : []));
  else {
    const d = count(ji, 1) / ji.length - count(other, 1) / other.length;
    out.push(`${say('黄历说吉利的', ji)}；${say('别的日子', other)}。`);
    if (n >= ENOUGH) out.push(Math.min(ji.length, other.length) < 3 ? few(xs, ji) : d >= 0.25 ? '吉利的日子顺得多，对你说得挺准。' : d <= -0.25 ? '反倒是别的日子更顺，对你说得不准。' : '两边差不多，对你说不上准。');
  }
  const chong = zhi ? xs.filter((x) => x.c === zhi) : [];
  if (chong.length >= 3) out.push(`冲你属相的 ${chong.length} 天里，不顺的有 ${count(chong, -1)} 天。`);
  const week = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ w, xs: Object.entries(all).filter(([d]) => new Date(`${d}T00:00:00Z`).getUTCDay() === w).map(([, x]) => x) })).filter((x) => x.xs.length >= 4);
  const best = [...week].sort((a, b) => count(b.xs, 1) / b.xs.length - count(a.xs, 1) / a.xs.length)[0];
  if (week.length === 7 && best && count(best.xs, 1) / best.xs.length >= 0.7) out.push(`周${'日一二三四五六'[best.w]}最顺，${best.xs.length} 天里顺 ${count(best.xs, 1)} 天。`);
  if (more) out.push(more);
  return out;
}
/** 往年同一天写过的那一句。 */
export function yearsAgo(all: Shuns, today: string): { n: number; note: string } | undefined {
  const x = Object.keys(all).filter((d) => d.slice(5) === today.slice(5) && d < today && all[d].n).pop();
  return x ? { n: Number(today.slice(0, 4)) - Number(x.slice(0, 4)), note: all[x].n! } : undefined;
}
