/** 没有立春的农历年（民间叫「寡年」）能不能结婚：婚嫁页、日课单、搜索、今日页「常问的」同一句（第三十三批 9.06）。 */
import { JIAZI } from './ganzhi';
import { lichunDay } from './lichun';
import years from './lunarYears.json';

const first = (y: number) => (years as unknown as Record<string, [string]>)[y]?.[0];
/** 这个农历年从初一到年底有几个立春；表里没有的年份给空。0＝「寡年」，2＝「双春年」。 */
export const chunCount = (y: number) => { const a = first(y), b = first(y + 1); return a && b ? [y, y + 1].filter((v) => lichunDay(v) >= a && lichunDay(v) < b).length : undefined; };
/** 公历这天落在哪个农历年。 */
export const lunarYearOf = (date: string) => { const y = Number(date.slice(0, 4)); return date < (first(y) ?? `${y}-02-01`) ? y - 1 : y; };
/** 从这天起，最近一个有 n 个立春的农历年：「农历丁未年（2027年2月6日起）」。 */
export const nearYear = (date: string, n: number) => {
  const from = lunarYearOf(date), y = [0, 1, 2, 3, 4, 5].map((i) => from + i).find((v) => chunCount(v) === n), d = y && first(y);
  return d ? `农历${JIAZI[(y - 4) % 60]}年（${y}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日起）` : '';
};
/** 只有近人的《中华择吉》《择吉术》记着这条民间忌讳，古时的择日书都没有（全库检索过）。 */
export const GUA_NIAN = '从大年初一到年三十没碰上立春的，民间叫「寡年」，有的地方说不宜结婚。这是民间忌讳，这里合看的八部书里没有这一条，这里不按它算；家里介意的，先和长辈商量。';
