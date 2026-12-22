/**
 * 「这一周」（D-0043 第四节）：往后 7 天每天一行、常办的几件挑哪天。等级、钟点、节俗、家里的日子全取现成那一处，这里只排。
 */
import { EVENT_LIST, showLabel, type EventId } from '../domain/almanacShared';
import { gap, plus } from '../domain/familyDays';
import { hairDays, openDays } from '../domain/forMe';
import { seasons } from '../domain/season';
import { fetchOften } from './api';
import { myDigest } from './digest';
import { familyAll, homeDays } from './homePlan';
import { eventState } from './homeLine';
import { leadBirth, type Jia } from './jia';
import { forMeDays } from './forMe';
import { comingDates } from './picked';
import { pickDefaults } from './pickArgs';

export interface WeekRow { date: string; /** 自己的、家里的、节日，要紧的在前 */ own: { name: string; hash: string }[]; say: string; hour?: string }
export interface WeekThing { event: EventId; /** 按生日挑的，点开看那天的「今天对你」 */ own?: true; name: string; days: { date: string; note: string }[]; /** 已经定了哪天、刚办过 */ state?: string }
export interface Week { from: string; rows: WeekRow[]; things: WeekThing[] }

/** 周日看的是下周：从明天起。 */
export const weekFrom = (today: string) => (new Date(`${today}T00:00:00Z`).getUTCDay() === 0 ? plus(today, 1) : today);
const FIRST: EventId[] = ['titou', 'yanke', 'chuxing', 'qiyue'];
/** 小事在前，再加自己改过的常看，最多六件。 */
export function weekEvents(): EventId[] {
  let own: EventId[] = [];
  try { const x: unknown = JSON.parse(localStorage.getItem('huangli.often') ?? '[]'); if (Array.isArray(x)) own = x.filter((e): e is EventId => EVENT_LIST.some((v) => v.id === e)); } catch { /* 坏了就按平常的 */ }
  return [...new Set([...own, ...FIRST])].slice(0, 6);
}
const NAME: Partial<Record<EventId, string>> = { titou: '理发', yanke: '约人吃饭', chuxing: '出远门', qiyue: '签约' };

export async function weekOfDays(today: string, jia: Jia): Promise<Week> {
  const from = weekFrom(today), end = plus(from, 6);
  const events = weekEvents();
  const items = events.map((e) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; });
  const birth = leadBirth(jia);
  const [digest, often, me] = await Promise.all([myDigest(), fetchOften(from, 7, items), birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? forMeDays(birth, from, 7, jia) : []]);
  const inWeek = <T extends { date: string }>(xs: T[]) => xs.filter((x) => x.date >= from && x.date <= end);
  const picks = inWeek(comingDates(from)).map((x) => ({ date: x.date, name: x.name, hash: x.hash }));
  const home = inWeek(homeDays(familyAll(from, jia), from)).map((x) => ({ date: x.date, name: x.title, hash: `#/wode?d=${x.date}` }));
  const fest = inWeek(seasons(from)).map((x) => ({ date: x.date, name: `${x.name}，${x.what.split('。')[0]}`, hash: `#/today?d=${x.date}` }));
  const rows = Array.from({ length: 7 }, (_, i): WeekRow => {
    const date = plus(from, i), d = digest.find((x) => x.d === date);
    return { date, own: [...picks, ...home, ...fest].filter((x) => x.date === date).map(({ name, hash }) => ({ name, hash })), say: /^办事挑/.test(d?.t ?? '') ? '' : d?.t ?? '', /* 钟点右边已写 */ ...(d?.h ? { hour: d.h } : {}) };
  });
  const things = events.map((event, i): WeekThing => {
    const st = eventState(event, today);
    // 填了生日：约人、理发和今日页「往后几天」同一处挑，两页不打架
    const mine = !me.length ? undefined : event === 'yanke' ? openDays(me, 'ren') : event === 'titou' ? hairDays(me) : undefined;
    const name = mine && event === 'yanke' ? '约人' : NAME[event] ?? showLabel(EVENT_LIST.find((x) => x.id === event)!.label);
    return {
      event, name, ...(mine ? { own: true as const } : {}),
      days: mine ? mine.map((date) => ({ date, note: '' })) : often.days.filter((d) => /吉/.test(d.tiers[i]?.tier ?? '')).map((d) => ({ date: d.date, note: d.tiers[i].only ?? '' })),
      ...(st.next && gap(st.next, today) >= 0 ? { state: `next:${st.next}` } : st.rest && st.last ? { state: `last:${st.last}` } : {}),
    };
  });
  return { from, rows, things };
}
