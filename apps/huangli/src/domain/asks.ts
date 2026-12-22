/**
 * 小六壬「我的占问」：写了想问什么的记下来，过后回来标准不准（第十轮 p25-2）；第二天今日页问一句（第十一轮 r39-2）。
 * 只存这台设备，最多 50 条。看病、轻生这类不记（domain/qiuzhu.ts）；早先记下的也不再列。
 */
import { helpKind } from './qiuzhu';
import { GONGS } from './xiaoliuren';

/** at：哪天问的（早先的记录没有，按起课那天算）；head：当时的一句话结论（早先的没有）；hit：准不准，null 是「不用再问」。 */
export type Ask = { q: string; date: string; time: string; gong: string; at?: string; head?: string; hit?: boolean | null };
const KEY = 'huangli.asks';
export function readAsks(): Ask[] {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => x && typeof x.q === 'string' && typeof x.date === 'string' && GONGS.some((g) => g.name === x.gong) && !helpKind(x.q)) : [];
  } catch {
    return [];
  }
}
export function writeAsks(l: Ask[]) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* 存不下就只在本页显示 */ }
  return l;
}
export const sameAsk = (a: Ask, b: Ask) => a.q === b.q && a.date === b.date && a.time === b.time;
export const addAsk = (l: Ask[], x: Ask) => (l.some((y) => sameAsk(x, y)) ? l : [x, ...l].slice(0, 50));
/** 标准不准，存好，返回新的一份。 */
export const markAsk = (a: Ask, hit: boolean | null | undefined) => writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, hit } : y)));

/** 标过几次、准了几次。 */
export const askScore = (l: Ask[]) => ({ marked: l.filter((x) => typeof x.hit === 'boolean').length, hit: l.filter((x) => x.hit === true).length });
/** 今日页用：这几天（昨天起，最多三天前）问过、还没标准不准的最近一课；when 是「昨天」「前天」「3 天前」。没有给 null。 */
export function askToReview(today: string, l: Ask[] = readAsks()): { ask: Ask; when: string } | null {
  const ago = (a: Ask) => Math.round((Date.parse(today) - Date.parse(a.at ?? a.date)) / 86400000);
  const ask = l.filter((a) => a.hit === undefined && ago(a) >= 1 && ago(a) <= 3).sort((a, b) => ago(a) - ago(b))[0];
  return ask ? { ask, when: ['昨天', '前天', '3 天前'][ago(ask) - 1] } : null;
}
