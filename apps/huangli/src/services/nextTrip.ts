/** 下一趟哪天走（D-0045，N18）：办完一趟当场就能定下一趟，钟点、去几天照上回的。等级和选日子「出行」同一个接口。 */
import { nowClock } from '../domain/almanacShared';
import { occurrences, plus } from '../domain/familyDays';
import { fetchOften } from './api';
import { goAt } from './drive';
import { bestHour } from './homePlan';
import { readFamily } from './family';
import { loadStore } from './jia';
import { daysTo, comingDates } from './picked';
import { pickDefaults } from './pickArgs';

export interface TripDay { date: string; tier: string; h: string; /** 照上回去几天，哪天回：避开凶日，前后挪两天；挪不开的没有 */ back?: string }
/** 往后 24 天里能走的，吉的在前、近的在前；自己另外定了事、记了「别的」日子（店里满房）的那天不推。取不到就抛。 */
export async function nextTrips(today: string, stay?: number): Promise<TripDay[]> {
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day), from = plus(today, 1);
  const busy = new Set([...comingDates(from).map((x) => x.date), ...readFamily().filter((x) => x.kind === 'other').map((x) => occurrences(x, from)[0].date)]);
  const parts = await Promise.all([0, 8, 16, 24, 32, 40, 48, 56].map((n) => fetchOften(plus(from, n), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const bad = new Map(parts.flatMap((p) => p.days).map(({ date, tiers: [t] }) => [date, !t || /凶/.test(t.tier)]));
  const backOf = (d: string) => (stay ? [0, 1, -1, 2, -2].map((n) => stay + n).filter((n) => n > 0).map((n) => plus(d, n)).find((x) => bad.get(x) === false) : undefined);
  const ok = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && !t.none && !/凶/.test(t.tier) && !busy.has(date) ? [{ date, tier: t.tier }] : []));
  // 头一个好日子；它前面有不好不坏、能早点走的，一起给（N18-O：只看二十来天，回一句「没有」）
  const good = ok.filter((x) => /吉/.test(x.tier)), soon = ok.find((x) => !/吉/.test(x.tier) && (!good[0] || daysTo(good[0].date, x.date) > 7));
  // 每天带上那天能走的钟点，和选日子同一处（N18-R：照上回 9 点半走，那天只有 5–7 点能用）
  return Promise.all((soon ? [soon, ...good] : good).slice(0, 2).map(async (x) => ({ ...x, ...((b) => (b ? { back: b } : {}))(backOf(x.date)), h: await bestHour('chuxing', '出远门', x.date) })));
}
/** 上回几点走、去了几天（定过返程的才知道）。 */
export function lastTrip(date: string): { at?: string; stay?: number } {
  const back = comingDates('').find((x) => x.event === 'chuxing' && x.name === '返程' && x.date >= date && daysTo(x.date, date) < 30);
  return { at: goAt(date), ...(back ? { stay: daysTo(back.date, date) } : {}) };
}
