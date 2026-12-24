/** 过年安排要问服务器的两样：每天的好时辰（和每天一句同一处算）、年前哪几天宜理发、搬家、出远门（和常看、选日子同一处算，按「我家」）。 */
import type { EventId } from '../domain/almanacShared';
import { gap } from '../domain/familyDays';
import { goodDays, type GoodDay } from './goodDays';
import { justCut } from './homeLine';
import type { Jia } from './jia';
import { pickDefaults } from './pickArgs';

export const BEFORE: [EventId, string][] = [['titou', '理发'], ['banjia', '搬家'], ['chuxing', '出远门']];


export { justCut };
/** 今天到除夕，三件事各有哪几天是上吉、次吉（services/goodDays.ts）；取不到就抛，页面写暂时查不到。 */
export const beforeDays = async (today: string, eve: string, jia: Jia): Promise<Partial<Record<EventId, GoodDay[]>>> => {
  const cut = justCut(today), all = await goodDays(today, gap(eve, today) + 1, BEFORE.map(([e]) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; }));
  return cut ? { ...all, titou: all.titou?.filter((x) => gap(x.date, cut) >= 21) } : all;
};
