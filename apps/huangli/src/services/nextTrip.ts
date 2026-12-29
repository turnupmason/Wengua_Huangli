/** 下一趟哪天走（D-0045，N18）：办完一趟当场就能定下一趟，钟点、去几天照上回的。等级和选日子「出行」同一个接口。 */
import { nowClock, type EventId } from '../domain/almanacShared';
import { plus, shyDay } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { fetchOften } from './api';
import { goAt } from './drive';
import { bestHour } from './homePlan';
import { aheadDay, busyDays } from './ahead';
import { answerOf, putAsk, readAsk } from './homeLine';
import { loadStore } from './jia';
import { daysTo, comingDates, type Coming } from './picked';
import { pickDefaults } from './pickArgs';

export interface TripDay { date: string; tier: string; h: string; /** 照上回去几天，哪天回：避开凶日，前后挪两天；挪不开的没有 */ back?: string }
/** 往后 24 天里能走的，吉的在前、近的在前；自己另外定了事、记了「别的」日子（店里满房）的那天不推。取不到就抛。 */
export async function nextTrips(today: string, stay?: number): Promise<TripDay[]> {
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day), from = plus(today, 1);
  const busy = new Set([...comingDates(from).filter((x) => x.event === 'chuxing').map((x) => x.date), ...busyDays(today)]);
  const parts = await Promise.all([0, 8, 16, 24, 32, 40, 48, 56].map((n) => fetchOften(plus(from, n), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const bad = new Map(parts.flatMap((p) => p.days).map(({ date, tiers: [t] }) => [date, !t || /凶/.test(t.tier) || !!t.wg?.includes('归忌') /* 这张表只拿来挑哪天回 */]));
  const backOf = (d: string) => (stay ? [0, 1, -1, 2, -2].map((n) => stay + n).filter((n) => n > 0).map((n) => plus(d, n)).find((x) => bad.get(x) === false) : undefined);
  const ok = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && !t.none && !/凶/.test(t.tier) && !busy.has(date) ? [{ date, tier: t.tier }] : []));
  // 头一天和首页、选日子那张卡同一处（32k-1）；它是「平」的，后面头一个好日子一起给（N18-O）
  const x0 = await aheadDay(today, 'chuxing', s.sets[s.cur] ?? {}, from), near = x0?.best?.after ? x0.best : x0, good = ok.filter((x) => /吉/.test(x.tier) && !shyDay(x.date) /* 老说法忌出远门的不荐 */ && (!near || x.date > near.d));
  // 每天带上那天能走的钟点，和选日子同一处（N18-R：照上回 9 点半走，那天只有 5–7 点能用）
  return Promise.all((near && !busy.has(near.d) ? [{ date: near.d, tier: near.t }, ...good] : good).slice(0, 2).map(async (x) => ({ ...x, ...((b) => (b ? { back: b } : {}))(backOf(x.date)), h: await bestHour('chuxing', '出远门', x.date) })));
}
/** HOME 得赶在前头回来的：年后开工、上班、开学；MUST 考试、签约、订婚这些，出门可能就是去办它。 */
const HOME = /开工|复工|开门|开业|开张|入职|报到|开学|上班/, MUST = new Set<EventId | undefined>(['kaoshi', 'qiyue', 'jiaqu', 'dinghun', 'banjia', 'zhuangxiu']);
const RANK = ['凶', '平', '次吉', '上吉'];
/** 「是去办这件事的吗」答过的：there 办完再回，home 得赶回来。 */
const goKey = (go: string, on: string) => `去办|${go}|${on}`;
export const answerGo = (go: string, on: string, there: boolean) => putAsk(goKey(go, on), there ? 'there' : 'home');
export interface Back { /** 出门那天 */ go: string; /** 哪件事：后头得赶回来的，或办完再回的（there） */ by: string; on: string; there?: true; /** 看不出是去办这件事、还是得赶回来办：先问 */ ask?: true; days: TripDay[] }
/** 定了哪天走、后头还定了别的事的：哪一两天回好些（N02g-5）。开工、上班这类得赶回来；订婚、考试这类先问是不是去办它的，到了当天、第二天就办的不用问，办完次日起才荐回程（12i-2：订婚前一天叫人飞回来）。
 * 定过返程的给 null；逢归忌（古书说忌回家）、大凶的不列，年前走的从初二看起，一天好的都没有就给「凶」里轻一些的。 */
export async function backDays(today: string): Promise<Back | null> {
  const xs = comingDates(plus(today, -30)).filter((x) => answerOf(x) !== 'moved');
  const hit = xs.filter((x) => x.event === 'chuxing' && x.name !== '返程').flatMap((go): Omit<Back, 'days'>[] => {
    if (xs.some((x) => x.event === 'chuxing' && x.date > go.date && (x.name === '返程' ? daysTo(x.date, go.date) <= 30 : x.date <= today))) return [];
    const next = xs.find((x) => x.event === 'chuxing' && x.date > go.date)?.date ?? '9';
    let last: Coming | undefined;
    for (const x of xs) {
      if (x.date < go.date || x.date >= next || daysTo(x.date, go.date) > 30 || x.event === 'chuxing') continue;
      const home = HOME.test(x.name), a = home ? 'home' : !MUST.has(x.event) ? '' : daysTo(x.date, go.date) <= 1 ? 'there' : readAsk()[goKey(go.date, x.date)] ?? (x.date > today ? 'ask' : 'there');
      if (a === 'there') last = x;
      else if (a === 'ask') return [{ go: go.date, by: x.name, on: x.date, ask: true }];
      else if (a && x.date > today && daysTo(x.date, go.date) > 1) return [{ go: last?.date ?? go.date, by: x.name, on: x.date }];
    }
    return last && daysTo(today, last.date) < 14 ? [{ go: last.date, by: last.name, on: last.date, there: true }] : [];
  })[0];
  if (!hit) return null;
  if (hit.ask) return { ...hit, days: [] };
  // 有得赶回来的，看到那天为止；没有的看办完以后两周
  const end = hit.there ? plus([hit.on, today].sort()[1], 15) : hit.on;
  const spring = guonian(hit.go).spring, from = [plus(hit.go, 1), today, ...(spring > hit.go && spring < end ? [plus(spring, 1)] : [])].sort().at(-1)!, n = daysTo(end, from), s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day);
  if (n < 1) return null;
  const parts = await Promise.all([0, 8, 16, 24].filter((k) => k < n).map((k) => fetchOften(plus(from, k), Math.min(8, n - k), [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])));
  const all = parts.flatMap((p) => p.days).flatMap(({ date, tiers: [t] }) => (t && RANK.includes(t.tier) && !t.wg?.includes('归忌') ? [{ date, tier: t.none ? '凶' : t.tier, h: '' }] : []));
  const ok = all.filter((x) => x.tier !== '凶');
  // 一样好的：得赶回来的挑晚的，假过完再走；办完就能回的挑早的
  return { ...hit, days: (ok.length ? ok : all).sort((x, y) => RANK.indexOf(y.tier) - RANK.indexOf(x.tier) || Number(!!shyDay(x.date)) - Number(!!shyDay(y.date)) || (hit.there ? x.date.localeCompare(y.date) : y.date.localeCompare(x.date))).slice(0, 2).sort((x, y) => x.date.localeCompare(y.date)) };
}
/** 上回几点走、去了几天（定过返程的才知道）。 */
export function lastTrip(date: string): { at?: string; stay?: number } {
  const back = comingDates('').find((x) => x.event === 'chuxing' && x.name === '返程' && x.date >= date && daysTo(x.date, date) < 30);
  return { at: goAt(date), ...(back ? { stay: daysTo(back.date, date) } : {}) };
}
