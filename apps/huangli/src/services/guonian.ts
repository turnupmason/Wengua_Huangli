/** 过年安排要问服务器的两样：每天的好时辰（和每天一句同一处算）、年前哪几天宜理发、搬家、出远门（和常看、选日子同一处算，按「我家」）。 */
import type { EventId } from '../domain/almanacShared';
import { gap } from '../domain/familyDays';
import { goodDays, type GoodDay } from './goodDays';
import { homeNow } from './digest';
import { eventState, healing, justCut } from './homeLine';
import type { Jia } from './jia';
import { pickDefaults } from './pickArgs';

export const BEFORE: [EventId, string][] = [['titou', '理发'], ['banjia', '搬家'], ['chuxing', '出远门']];

/** 还要挑的那几件：搬完了的不再列搬家（16g-B）；做七没完的不推理发，自己定了的照写（N26-2）。 */
export const beforeOf = (today: string) => BEFORE.filter(([e]) => { const s = eventState(e, today); return !!s.next || !(e === 'banjia' ? s.rest : e === 'titou' && homeNow(today).sad?.(today)); });
/** 提醒里点名的：定好的、年前不用再剪的也不提。 */
export const beforeLeft = (at: string, eve: string): string[] => beforeOf(at).filter(([e]) => { const { next, last } = eventState(e, at); return !(next && next <= eve) && !(e === 'titou' && last && gap(eve, last) < 21); }).map(([, n]) => n);
export { justCut };
/** 今天到除夕，三件事各有哪几天是上吉、次吉（services/goodDays.ts）；取不到就抛，页面写暂时查不到。 */
export const beforeDays = async (today: string, eve: string, jia: Jia): Promise<Partial<Record<EventId, GoodDay[]>>> => {
  const cut = justCut(today), all = await goodDays(today, gap(eve, today) + 1, BEFORE.map(([e]) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; }));
  // 做七的日子、手术后养着的那半个月不列（N26g-3、10g-C）；忌日照列，旁边写一声
  return Object.fromEntries(BEFORE.map(([e]) => [e, all[e]?.filter((x) => !(x.sang && !/忌日$/.test(x.sang)) && !(e === 'titou' && (healing(x.date) || (cut && gap(x.date, cut) < 21))))]));
};
