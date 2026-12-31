/**
 * 农历月日、分至四立清明按表算（1901–2100 年）：第一眼就要用的（哪天逢杨公忌、家里的日子、过年安排）不带整个历法库（压缩后 62 KB）。
 * 表由 scripts/build-startup-calendar.ts 从历法库生成，tests/startup-calendar.test.ts 逐日核对。
 */
import { animalOf } from './animalOf';
import { birthGz } from './lichun';
import { first, months, terms } from './lunarTable.json';

const DAY = 864e5, FROM = 1900;
const num = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
/** 每个农历年 [正月初一的日序号, 各月 [几月（闰月是负的）, 几天]]。 */
const YEARS: [number, [number, number][]][] = [];
let at = first;
for (let i = 0; i < months.length; i += 4) {
  const v = parseInt(months.slice(i, i + 4), 36), leap = v >> 13, ms: [number, number][] = [];
  for (let m = 1; m <= 12; m++) for (const k of m === leap ? [m, -m] : [m]) ms.push([k, 29 + ((v >> ms.length) & 1)]);
  YEARS.push([at, ms]);
  at += ms.reduce((s, [, n]) => s + n, 0);
}
const year = (y: number) => YEARS[Math.min(YEARS.length - 1, Math.max(0, y - FROM))];
/** 公历这天的农历：m 是负的就是闰月。 */
export function lunarOf(date: string): { y: number; m: number; d: number } {
  const n = num(date);
  let y = Number(date.slice(0, 4));
  if (n < year(y)[0]) y--;
  let d = n - year(y)[0];
  for (const [m, len] of year(y)[1]) { if (d < len) return { y, m, d: d + 1 }; d -= len; }
  throw new Error('农历日期错误');
}
/** 立春和正月初一之间生的，按立春算的属相和平常说的差一个：两样都说清，别叫人去改对的年份（盲审五 w38m-M3）；一样的给空。 */
export function twoShu(date: string, gz = birthGz(date)): string {
  if (!gz) return '';
  const a = animalOf(gz), b = '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(lunarOf(date).y - 4) % 12];
  return a === b ? '' : `按立春算属${a}，平常说属${b}，年份没填错`;
}
/** 农历那个月有几天；没有这个闰月的给 0。 */
export const monthDays = (y: number, m: number): number => year(y)[1].find(([k]) => k === m)?.[1] ?? 0;
/** 农历换成公历；那个月没有三十的取月底。 */
export function lunarToSolar(y: number, m: number, d: number): string {
  let n = year(y)[0];
  for (const [k, len] of year(y)[1]) { if (k === m) return iso(n + Math.min(d, len) - 1); n += len; }
  throw new Error('农历日期错误');
}
/** 农历月、日的叫法。放这里不放小六壬那份：神诞页要用，而 iPhone 首版不带小六壬。 */
// 第八轮 P13／F39：简体农历月名和全站同一叫法「冬月」「腊月」（繁体由 fanti.ts 换回十一月、十二月）
export const MON_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
export const dayCn = (d: number) => (d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${'一二三四五六七八九'[d - 21]}` : '三十');
/** 节气名，和这个节气在表里最早是几月几日。 */
const TERMS: [string, string][] = [['立春', '02-03'], ['春分', '03-19'], ['清明', '04-04'], ['立夏', '05-04'], ['夏至', '06-20'], ['立秋', '08-06'], ['秋分', '09-22'], ['立冬', '11-06'], ['冬至', '12-21'],
  ['小寒', '01-04'], ['惊蛰', '03-04'], ['芒种', '06-04'], ['小暑', '07-05'], ['白露', '09-06'], ['寒露', '10-07'], ['大雪', '12-06']];
const BIG = 9; // 前九个是分、至、四立、清明
/** 公历这一年的分、至、四立、清明是哪天。 */
export const termDay = (y: number, name: string): string => { const i = TERMS.findIndex(([t]) => t === name); return iso(num(`${y}-${TERMS[i][1]}`) + Number(terms[(y - FROM) * TERMS.length + i] ?? 0)); };
/** 这天交的是不是分、至、四立、清明；别的节气给空。 */
export const termOn = (date: string): string => TERMS.slice(0, BIG).find(([t]) => termDay(Number(date.slice(0, 4)), t) === date)?.[0] ?? '';
/** 这天交的是哪个「节」（换月的十二个，不算中气）；不交节给空。 */
export const jieOn = (date: string): string => TERMS.find(([t]) => !/[分至]$/.test(t) && termDay(Number(date.slice(0, 4)), t) === date)?.[0] ?? '';
/** 从 from 起 n 天里逢归忌的（正丑二寅三子，按节气月；和 server/yuxiaji.ts GUIJI 同一张表）；gz 给那天的日支。只管往哪天推，不判等级。 */
export function guijiDays(from: string, n: number, gz: (d: string) => string): string[] {
  const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'], out: string[] = [];
  for (let i = -32, m = -1; i < n; i++) { const d = iso(num(from) + i), at = JIE.indexOf(jieOn(d)); if (at >= 0) m = at; if (i >= 0 && m >= 0 && gz(d) === '丑寅子'[m % 3]) out.push(d); }
  return out;
}
