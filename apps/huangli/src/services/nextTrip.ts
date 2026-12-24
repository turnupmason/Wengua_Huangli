/** 下一趟哪天走（D-0045，N18）：办完一趟当场就能定下一趟，钟点、去几天照上回的。等级和选日子「出行」同一个接口。 */
import { nowClock, type EventId } from '../domain/almanacShared';
import { occurrences, plus } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { fetchOften } from './api';
import { goAt } from './drive';
import { bestHour } from './homePlan';
import { readFamily } from './family';
import { answerOf } from './homeLine';
import { loadStore } from './jia';
import { daysTo, comingDates } from './picked';
import { pickDefaults } from './pickArgs';

export interface TripDay { date: string; tier: string; h: string; /** 照上回去几天，哪天回：避开凶日，前后挪两天；挪不开的没有 */ back?: string }
/** 往后 24 天里能走的，吉的在前、近的在前；自己另外定了事、记了「别的」日子（店里满房）的那天不推。取不到就抛。 */
export async function nextTrips(today: string, stay?: number): Promise<TripDay[]> {
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day), from = plus(today, 1);
  const busy = new Set([...comingDates(from).map((x) => x.date), ...readFamily().filter((x) => x.kind === 'other').map((x) => occurrences(x, from)[0].date)]);
  const parts = await Promise.all([0, 8, 16, 24, 32, 40, 48, 56].map((n) => fetchOften(plus(from, n), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const bad = new Map(parts.flatMap((p) => p.days).map(({ date, tiers: [t] }) => [date, !t || /凶/.test(t.tier) || !!t.wg?.includes('归忌') /* 这张表只拿来挑哪天回 */]));
  const backOf = (d: string) => (stay ? [0, 1, -1, 2, -2].map((n) => stay + n).filter((n) => n > 0).map((n) => plus(d, n)).find((x) => bad.get(x) === false) : undefined);
  const ok = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && !t.none && !/凶/.test(t.tier) && !busy.has(date) ? [{ date, tier: t.tier }] : []));
  // 头一个好日子；它前面有不好不坏、能早点走的，一起给（N18-O：只看二十来天，回一句「没有」）
  const good = ok.filter((x) => /吉/.test(x.tier)), soon = ok.find((x) => !/吉/.test(x.tier) && (!good[0] || daysTo(good[0].date, x.date) > 7));
  // 每天带上那天能走的钟点，和选日子同一处（N18-R：照上回 9 点半走，那天只有 5–7 点能用）
  return Promise.all((soon ? [soon, ...good] : good).slice(0, 2).map(async (x) => ({ ...x, ...((b) => (b ? { back: b } : {}))(backOf(x.date)), h: await bestHour('chuxing', '出远门', x.date) })));
}
/** 得赶在前头回来的：年后开工、上班、开学，和定好的考试、签约这些。 */
const HOME = /开工|复工|开门|开业|开张|入职|报到|开学|上班/, MUST = new Set<EventId | undefined>(['kaoshi', 'qiyue', 'jiaqu', 'dinghun', 'banjia', 'zhuangxiu']);
const RANK = ['凶', '平', '次吉', '上吉'];
/** 定了哪天走、又定了哪天得在家的：中间哪一两天回好些（N02g-5）。定过返程的给 null；逢归忌（古书说忌回家）、大凶的不列，年前走的从初二看起，一天好的都没有就给「凶」里轻一些的。 */
export async function backDays(today: string): Promise<{ by: string; on: string; days: TripDay[] } | null> {
  const xs = comingDates(plus(today, -30)).filter((x) => answerOf(x) !== 'moved');
  const hit = xs.filter((x) => x.event === 'chuxing' && x.name !== '返程').flatMap((go) => {
    const by = xs.find((x) => x.date > plus(go.date, 1) && x.date > today && daysTo(x.date, go.date) <= 30 && (HOME.test(x.name) || MUST.has(x.event)));
    return by && !xs.some((x) => x.event === 'chuxing' && x.date > go.date && x.date <= by.date) ? [{ go: go.date, by }] : [];
  })[0];
  if (!hit) return null;
  const spring = guonian(hit.go).spring, from = [plus(hit.go, 1), today, ...(spring > hit.go && spring < hit.by.date ? [plus(spring, 1)] : [])].sort().at(-1)!, n = daysTo(hit.by.date, from), s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day);
  if (n < 1) return null;
  const parts = await Promise.all([0, 8, 16, 24].filter((k) => k < n).map((k) => fetchOften(plus(from, k), Math.min(8, n - k), [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const all = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && RANK.includes(t.tier) && !t.wg?.includes('归忌') ? [{ date, tier: t.none ? '凶' : t.tier, h: '' }] : []));
  const ok = all.filter((x) => x.tier !== '凶');
  // 一样好的挑晚的：假过完再走
  return { by: hit.by.name, on: hit.by.date, days: (ok.length ? ok : all).sort((x, y) => RANK.indexOf(y.tier) - RANK.indexOf(x.tier) || y.date.localeCompare(x.date)).slice(0, 2).sort((x, y) => x.date.localeCompare(y.date)) };
}
/** 上回几点走、去了几天（定过返程的才知道）。 */
export function lastTrip(date: string): { at?: string; stay?: number } {
  const back = comingDates('').find((x) => x.event === 'chuxing' && x.name === '返程' && x.date >= date && daysTo(x.date, date) < 30);
  return { at: goAt(date), ...(back ? { stay: daysTo(back.date, date) } : {}) };
}
