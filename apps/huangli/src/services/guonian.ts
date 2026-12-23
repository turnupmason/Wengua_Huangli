/** 过年安排要问服务器的两样：每天的好时辰（和每天一句同一处算）、年前哪几天宜理发、搬家、出远门（和常看、选日子同一处算，按「我家」）。 */
import type { EventId } from '../domain/almanacShared';
import { gap } from '../domain/familyDays';
import { apiBase, tzName } from './api';
import { digest } from './digest';
import { goodDays, type GoodDay } from './goodDays';
import { eventState } from './homeLine';
import { leadBirth, type Jia } from './jia';
import { pickDefaults } from './pickArgs';

export const BEFORE: [EventId, string][] = [['titou', '理发'], ['banjia', '搬家'], ['chuxing', '出远门']];

/** 断网就用手机里存的那几天，别的不写钟点。 */
export async function guonianHours(dates: string[], today: string): Promise<Record<string, string | undefined>> {
  const near = Object.fromEntries((await digest().catch(() => [])).map((d) => [d.d, d.h]));
  const far = dates.filter((d) => !(d in near)).slice(0, 16);
  if (!far.length) return near;
  const tzn = tzName(today);
  const more = await fetch(`${apiBase()}/api/almanac/digest?on=${far.join(',')}${tzn ? `&tzn=${encodeURIComponent(tzn)}` : ''}`)
    .then(async (r) => (r.ok ? ((await r.json()) as { hours: Record<string, string> }).hours : {})).catch(() => ({}));
  return { ...near, ...more };
}

/** 刚剪过的，哪天剪的（三周内不再推，L03-O）。 */
export const justCut = (today: string) => { const s = eventState('titou', today); return s.rest && !s.nurse ? s.last : undefined; };
/** 今天到除夕，三件事各有哪几天是上吉、次吉（services/goodDays.ts）；取不到就抛，页面写暂时查不到。 */
export const beforeDays = async (today: string, eve: string, jia: Jia): Promise<Partial<Record<EventId, GoodDay[]>>> => {
  const cut = justCut(today), all = await goodDays(today, gap(eve, today) + 1, BEFORE.map(([e]) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; }), leadBirth(jia));
  return cut ? { ...all, titou: all.titou?.filter((x) => gap(x.date, cut) >= 21) } : all;
};
