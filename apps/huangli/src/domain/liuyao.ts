/**
 * 六曜（在日本的人看的，N36）：只报名字，不判吉凶、不进挑日子。旧历按日本时间算——朔在北京时间 23 点以后的那个月，日本已经过了零点，初一晚一天
 * （2027 年春节 2 月 6 日，日本旧正月 2 月 7 日）。每月初一排哪个、怎么轮见《中华择吉》六曜择吉术。用法：liuyao('2027-01-21') → '先胜'，给不给由调用处看时区。
 */
import { LunarUtil, ShouXingUtil, Solar } from 'lunar-javascript';
import './lunarCache';
import { plus } from './familyDays';

const DAY = 864e5, J2000 = 2451545;
/** 这个月的朔在北京时间几点（带小数）；first 是我们的初一。 */
export function shuoHour(first: string): number {
  const jd = Date.parse(first) / DAY + 2440588;
  const t = ShouXingUtil.shuoHigh(Math.floor((jd + 14 - J2000 - 6) / 29.5306) * Math.PI * 2);
  return (((t + 0.5) % 1) + 1) % 1 * 24;
}
/** 日本的旧历月、日，闰月用前一个月的数。 */
export function jpLunar(date: string): [m: number, d: number] {
  const l = Solar.fromYmd(...(date.split('-').map(Number) as [number, number, number])).getLunar(), m = Math.abs(l.getMonth()), d = l.getDay();
  if (shuoHour(plus(date, 1 - d)) < 23) return [m, d];
  if (d > 1) return [m, d - 1];
  const [m0, d0] = jpLunar(plus(date, -1));
  return [m0, d0 + 1];
}
export const liuyao = (date: string): string => { const [m, d] = jpLunar(date); return ['大安', '赤口', '先胜', '友引', '先负', '佛灭'][(m + d) % 6]; };
const lun = ([m, d]: [number, number]) => `${LunarUtil.MONTH[m]}月${LunarUtil.DAY[d]}`, md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 日本这个月晚一天起的，点开书里那一段先说清（N36i-2：首页「正月初一 大安」，书里写「正、七初一：先胜」）；一样的给空。 */
export function jpSay(date: string): string {
  const d = Solar.fromYmd(...(date.split('-').map(Number) as [number, number, number])).getLunar().getDay(), jp = jpLunar(date);
  if (jp[1] === d) return '';
  const first = plus(date, 2 - d);
  return `日本的旧历这个月晚一天，${lun(jpLunar(first))}是 ${md(first)}。${date === first ? '' : `${md(date)}在日本${d === 1 ? '还' : ''}是${lun(jp)}，`}所以写「${liuyao(date)}」。`;
}
/** 《中华择吉》讲六曜那一段。 */
export const LIUYAO_HREF = `#/dianji/book?b=B081&s=${encodeURIComponent('五、六曜择吉术')}`;
