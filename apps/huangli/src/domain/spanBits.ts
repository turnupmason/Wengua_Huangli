/** 他说的那段时间：长什么样、哪天算在里头。怎么从话里认出来在 spanParts.ts、askSpan.ts，打字问了才取（askLate.ts）。 */
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10); // 同 searchDays.ts，那份带着农历节气的认法
export interface Span { from: string; to: string; /** 他说的那几个字 */ say: string; /** 说的是分开的几天（9 号或者 19 号）；没有就是 from 到 to 连着的 */ days?: string[] }
export interface Off { ok: (d: string) => boolean; /** 照他的话说一遍 */ say: string; /** 后半句：下面怎么列 */ list: string }
export interface Hours { a: number; b: number; say: string }
/** 这天在不在他说的时间里：推哪天、默认停在哪天、范围怎么写，都只认这一处。 */
export const inSpan = (s: Span, d: string): boolean => (s.days ? s.days.includes(d) : d >= s.from && d <= s.to);
/** 从 month 一号起 n 天，算不算各占一位，写成十六进制（末尾的 0 去掉）：服务器照这一份筛，不各算各的。 */
export const bits = (month: string, n: number, ok: (d: string) => boolean): string => Array.from({ length: Math.ceil(n / 4) }, (_, i) => [0, 1, 2, 3].reduce((x, k) => x * 2 + Number(ok(addDays(`${month}-01`, i * 4 + k))), 0).toString(16)).join('').replace(/0+$/, '') || '0';
