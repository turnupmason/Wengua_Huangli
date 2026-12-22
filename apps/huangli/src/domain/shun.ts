/**
 * 「今天顺不顺」（D-0043 第三节）：一天点一下，攒起来看黄历说的和自己过的对不对得上。
 * 只数数、照实说，不说「因为」，不改吉凶。记的时候把那天黄历怎么说一起存下，以后不重算。
 */
/** v 顺 1、平常 0、不顺 -1；j 黄历那天是不是吉利的一天；c 那天冲的地支；n 自己写的一句。 */
export interface Shun { v: 1 | 0 | -1; j?: boolean; c?: string; n?: string }
export type Shuns = Record<string, Shun>;
export const SHUN_WORD = { 1: '顺', 0: '平常', [-1]: '不顺' } as Record<number, string>;
/** 记满几天才说规律；写一句最多几个字；最多留几天（两年多）。 */
export const ENOUGH = 14, NOTE_MAX = 40, KEEP_DAYS = 800;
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
/** 自己的规律，一句一条。zhi：本人属相的地支，不知道就不说冲。 */
export function shunSays(all: Shuns, zhi = ''): string[] {
  const xs = Object.values(all), n = xs.length;
  if (!n) return [];
  if (n < ENOUGH) return [`记了 ${n} 天。再记 ${ENOUGH - n} 天，就能看黄历说的和你过的对不对得上。`];
  const out = [`记了 ${n} 天：${[1, 0, -1].map((v) => `${SHUN_WORD[v]} ${count(xs, v)} 天`).join('，')}。`];
  const ji = xs.filter((x) => x.j === true), other = xs.filter((x) => x.j === false);
  if (ji.length >= 5 && other.length >= 5) {
    const d = count(ji, 1) / ji.length - count(other, 1) / other.length;
    out.push(`${say('黄历说吉利的', ji)}；${say('别的日子', other)}。${d >= 0.25 ? '目前看，吉利的日子顺得多些。' : d <= -0.25 ? '目前看，反倒是别的日子更顺。' : '目前看差不多。'}`);
  }
  const chong = zhi ? xs.filter((x) => x.c === zhi) : [];
  if (chong.length >= 3) out.push(`冲你属相的 ${chong.length} 天里，不顺的有 ${count(chong, -1)} 天。`);
  const week = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ w, xs: Object.entries(all).filter(([d]) => new Date(`${d}T00:00:00Z`).getUTCDay() === w).map(([, x]) => x) })).filter((x) => x.xs.length >= 4);
  const best = [...week].sort((a, b) => count(b.xs, 1) / b.xs.length - count(a.xs, 1) / a.xs.length)[0];
  if (week.length === 7 && best && count(best.xs, 1) / best.xs.length >= 0.7) out.push(`周${'日一二三四五六'[best.w]}最顺，${best.xs.length} 天里顺 ${count(best.xs, 1)} 天。`);
  if (n < 60) out.push('天数还少，看着玩。');
  return out;
}
/** 往年同一天写过的那一句。 */
export function yearsAgo(all: Shuns, today: string): { n: number; note: string } | undefined {
  const x = Object.keys(all).filter((d) => d.slice(5) === today.slice(5) && d < today && all[d].n).pop();
  return x ? { n: Number(today.slice(0, 4)) - Number(x.slice(0, 4)), note: all[x].n! } : undefined;
}
