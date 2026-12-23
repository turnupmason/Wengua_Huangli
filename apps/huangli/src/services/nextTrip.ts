/** 下一趟哪天走（D-0045，N18）：办完一趟当场就能定下一趟，钟点、去几天照上回的。等级和选日子「出行」同一个接口。 */
import { nowClock } from '../domain/almanacShared';
import { occurrences, plus } from '../domain/familyDays';
import { fetchOften } from './api';
import { goAt } from './drive';
import { readFamily } from './family';
import { loadStore } from './jia';
import { daysTo, comingDates } from './picked';
import { pickDefaults } from './pickArgs';

export interface TripDay { date: string; tier: string }
/** 往后 24 天里能走的，吉的在前、近的在前；自己另外定了事、记了「别的」日子（店里满房）的那天不推。取不到就抛。 */
export async function nextTrips(today: string): Promise<TripDay[]> {
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day), from = plus(today, 1);
  const busy = new Set([...comingDates(from).map((x) => x.date), ...readFamily().filter((x) => x.kind === 'other').map((x) => occurrences(x, from)[0].date)]);
  const parts = await Promise.all([0, 8, 16].map((n) => fetchOften(plus(from, n), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const ok = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && !t.none && !/凶/.test(t.tier) && !busy.has(date) ? [{ date, tier: t.tier }] : []));
  return [...ok.filter((x) => /吉/.test(x.tier)), ...ok.filter((x) => !/吉/.test(x.tier))].slice(0, 2);
}
/** 上回几点走、去了几天（定过返程的才知道）。 */
export function lastTrip(date: string): { at?: string; stay?: number } {
  const back = comingDates('').find((x) => x.event === 'chuxing' && x.name === '返程' && x.date >= date && daysTo(x.date, date) < 30);
  return { at: goAt(date), ...(back ? { stay: daysTo(back.date, date) } : {}) };
}
