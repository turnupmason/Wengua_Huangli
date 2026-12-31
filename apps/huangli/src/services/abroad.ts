/**
 * 在国外过年那张单子（domain/abroadYear.ts）做到哪了。只存本机，跟着「存一份」走。
 * 键是「哪年|哪件」，值是哪天做好的；「哪年|off」今年不用这张；「哪年|solo」国内一个人过、不回家的也要这张。到了明年键换了年，自己从头来。
 */
import { abroadCal, abroadYear, eveShort, eveTwo, nowAt, spanSay, type AbroadYear } from '../domain/abroadYear';
import { nianLocal, ymd } from '../domain/almanacShared';
import { gap, mdOf, plus } from '../domain/familyDays';
import { HOMING } from '../domain/homeSay';
import { answerOf } from './homeLine';
import { comingDates } from './picked';
import { guonian } from '../domain/guonian';
import { mournYear, readFamily } from './family';
import { beforeLeft } from './guonian';
import { holidayDefault } from './holidayRegion';
import { eventState } from './homeLine';
import { readRemind } from './remindStore';

const KEY = 'huangli.abroad.v1'; // 首页倒数那份存着的也认它（homeLine.ts soonKey）
const read = (): Record<string, string> => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
/** 记一笔；v 不给是撤回。存不下给 false。 */
export function abroadPut(year: string, k: string, v?: string): boolean {
  const { [`${year}|${k}`]: _, ...rest } = read();
  try { localStorage.setItem(KEY, JSON.stringify(v ? { ...rest, [`${year}|${k}`]: v } : rest)); return true; } catch { return false; }
}
export interface Abroad { y: AbroadYear; /** 眼下是第几件 */ at: number; done: (key: string) => boolean; /** 点了「这件不用」的（也算 done，不再列、不再提醒） */ skip: (key: string) => boolean; solo: boolean; /** 今年点过「不用这张」 */ off: boolean }
/** 年前定好的那趟回家，哪天走。 */
const backOn = (spring: string) => comingDates('').find((x) => x.event === 'chuxing' && HOMING.test(x.name) && x.date < spring && x.date > plus(spring, -60) && answerOf(x) !== 'moved')?.date;
const optOf = (spring: string, solo: boolean, hair?: string) => ({ hair, back: backOn(spring), solo, mourn: mournYear(spring), gone: readFamily().some((x) => x.kind === 'ji' && /[爸妈父母]/.test(x.name)), zao: readRemind().zao, region: holidayDefault() });
/** 还没做的几件，跟着过年安排加到日历（services/guonian.ts）。 */
export const abroadCalOf = (today: string, solo = false, hair?: string) => { const { spring } = guonian(today), x = abroad(today, solo); return x ? abroadCal(today, optOf(spring, x.solo, hair), x.done) : []; };
/** 小年那件里的头发哪天剪：定好的先用；不然小年起（过了小年的从今天起）头一个合适的，和首页「理发改天」、「往后几天」同一处算。刚剪过、年前不用再剪的给空字；取不到、没有合适的给 undefined。 */
export async function abroadHair(today: string, avoid?: string[]): Promise<string | undefined> {
  const { eve, rows } = guonian(today, readRemind().zao), zao = rows.find((x) => x.key.startsWith('xiaonian'))?.date;
  if (!zao || today > eve) return undefined;
  const { next } = eventState('titou', today);
  if (next && next <= eve) return next;
  if (!beforeLeft(today, eve).includes('理发')) return '';
  const from = [zao, today].sort()[1];
  return (await import('./goodDays')).firstHair(from, gap(eve, from), avoid).catch(() => undefined);
}
/** 该不该有这张：人在国外的都有；国内的，搜「一个人过年」进来（solo）过才有。 */
export function abroad(today: string, solo = false, hair?: string): Abroad | undefined {
  const s = read(), { spring } = guonian(today), year = spring.slice(0, 4), away = !nianLocal();
  if (!away && !solo && !s[`${year}|solo`]) return undefined;
  const y = abroadYear(today, { ...optOf(spring, !away, hair), hour: hereH(today) });
  return { y, at: nowAt(y, today), done: (k) => !!s[`${year}|${k}`] || !!y.items.find((x) => x.key === k)?.auto, skip: (k) => s[`${year}|${k}`] === 'x', solo: !away, off: !!s[`${year}|off`] };
}
/** 除夕那天的今日图，头一句写两边的钟点，发给家里人；人在国内的、家里有白事的给空。 */
export const eveShare = (date: string): string => { const s = abroad(date); return s && !s.solo && date === s.y.eve && !mournYear(s.y.spring) ? eveTwo(date) : ''; };
/** 手机上这一天过到几点：页面按北京时间翻得早的，手机上还没到那天算 0 点。 */
const hereH = (day: string): number => { const d = new Date(), t = ymd(d); return t < day ? 0 : t > day ? 23 : d.getHours(); };
/** 首页最上面那行：「这周：寄东西回家」；做好了、没到第一件、过了除夕的给空。除夕当天写国内那时是这边几点。 */
export function abroadTodo(today: string, hair?: string): string {
  const s = abroad(today, false, hair), x = s?.y.items[s.at];
  if (!s || !x || s.off || x.on > today || today > s.y.eve || s.done(x.key)) return '';
  return today === s.y.eve ? (s.solo ? x.short : eveShort(s.y.eve, undefined, hereH(today))) : `${x.key === '小年' ? '小年' : spanSay(s.y, s.at, today)}：${x.short}`;
}
/** 「过年安排」那一行写什么；没有这张单子、过了除夕的给空，照旧写下一个日子。 */
export function abroadRow(today: string): string {
  const s = abroad(today);
  if (!s || s.off || today > s.y.eve) return '';
  const x = s.y.items[s.at], n = gap(s.y.eve, today);
  if (!n) return `今天除夕，${s.solo ? x.short : eveShort(s.y.eve, undefined, hereH(today))}`;
  const left = n === 1 ? '明天除夕' : `除夕还有 ${n} 天`;
  if (x.on > today) return gap(x.on, today) > 7 ? '' : `${left}，${mdOf(x.on)}起一周做一件`;
  return `${left}，${spanSay(s.y, s.at, today)}${s.done(x.key) ? '的做好了' : '做一件'}`;
}
