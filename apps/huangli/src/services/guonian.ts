/** 过年安排要问服务器的两样：每天的好时辰（和每天一句同一处算）、年前哪几天宜理发、搬家、出远门（和常看、选日子同一处算，按「我家」）。 */
import type { EventId } from '../domain/almanacShared';
import { gap, plus } from '../domain/familyDays';
import { apiBase, fetchOften, tzName } from './api';
import { digest } from './digest';
import type { Jia } from './jia';
import { pickDefaults } from './pickArgs';

/** note：那天要一起说的，只有几点能用、逢归忌往亡（和选日子同一句）。 */
export interface GoodDay { date: string; note: string }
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

/** 今天到除夕，三件事各有哪几天是上吉、次吉。接口一次最多 8 天，几段同时取；取不到就抛，页面写暂时查不到。 */
export async function beforeDays(today: string, eve: string, jia: Jia): Promise<Record<string, GoodDay[]>> {
  const items = BEFORE.map(([e]) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; });
  const n = gap(eve, today) + 1;
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(plus(today, i * 8), Math.min(8, n - i * 8), items)));
  const days = parts.flatMap((p) => p.days);
  return Object.fromEntries(BEFORE.map(([e], i) => [e, days.filter((d) => /吉/.test(d.tiers[i]?.tier ?? '')).map((d): GoodDay => ({ date: d.date, note: [d.tiers[i].only, d.tiers[i].wg && `逢${d.tiers[i].wg}`].filter(Boolean).join('，') }))]));
}
