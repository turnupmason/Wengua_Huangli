/**
 * 「这一周」（D-0043 第四节）：往后 7 天每天一行、常办的几件挑哪天。等级、钟点、节俗、家里的日子全取现成那一处，这里只排。
 */
import { EVENT_LIST, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { gap, plus } from '../domain/familyDays';
import { openDays } from '../domain/forMe';
import { yearEnd } from '../domain/nearBest';
import { todayHoursAhead, todayHoursShort } from '../domain/todayShare';
import { fetchZiliao } from './api';
import { seasons } from '../domain/season';
import { myDigest } from './digest';
import { goodDays, topDays } from './goodDays';
import { homeAll, hourSay } from './homePlan';
import { hoursFor } from './hours';
import { eventState, openDates } from './homeLine';
import { leadBirth, type Jia } from './jia';
import { forMeDays } from './forMe';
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
  // 考试、看病的日子不是自己挑的（D-0042），不列
  return [...new Set([...own, ...FIRST])].filter((e) => e !== 'kaoshi' && e !== 'qiuyi').slice(0, 6);
}
const NAME: Partial<Record<EventId, string>> = { titou: '理发', yanke: '约人吃饭', chuxing: '出远门', qiyue: '签约' };

/** 自己定的、家里的、节日，要紧的在前；这一周的页面和周日晚上的提醒都从这里取。 */
export const weekOwn = (from: string, jia: Jia): { date: string; name: string; what?: string; hash: string }[] => [
  ...openDates(from).map((x) => ({ date: x.date, name: x.name, hash: x.hash })),
  ...homeAll(from, jia).map((x) => ({ date: x.date, name: x.title, hash: `#/wode?d=${x.date}` })),
  ...seasons(from).map((x) => ({ date: x.date, name: x.name, what: x.what.split('。')[0], hash: `#/today?d=${x.date}` })),
];

export async function weekOfDays(today: string, jia: Jia): Promise<Week> {
  const from = weekFrom(today);
  const events = weekEvents().filter((e) => !eventState(e, today).nurse); // 刚做完手术的，这一周不推理发（r10-A）
  const items = events.map((e) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; });
  const birth = leadBirth(jia);
  // 理发多看几天：下周有更好的一天也说（nearBest 往后看 7 天）
  const now = nowClock(), to = plus(from, 7);
  const own = openDates(from).filter((x) => x.event && x.date < to);
  // 今天的好钟点过了没有，和今日页第一屏的好时辰同一处算（L01-I、N09-新3）
  const [left, digest, often, hours, me] = await Promise.all([from === now.day ? fetchZiliao(from).then((z) => todayHoursAhead(hoursFor(z.hours, jia).hours, now.h)).catch(() => null) : null, myDigest(), goodDays(from, 14, items, birth), Promise.all(own.map(hourSay)), birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? forMeDays(birth, from, 7, jia) : []]);
  const mineDays = weekOwn(from, jia);
  const rows = Array.from({ length: 7 }, (_, i): WeekRow => {
    const date = plus(from, i), d = digest.find((x) => x.d === date);
    // 当天有定好的事：写那件事的钟点，不再写平常办事的那一份，一天不出两套（N03-3）
    const at = own.flatMap((x, k) => (x.date === date && hours[k] ? [{ hash: x.hash, say: hours[k] }] : []));
    const gone = date === now.day && !!left?.past.length;
    const night = gone && todayHoursShort(left!.ahead)?.replace(/^[^：]*：/, left!.still.replace('：', ''));
    return { date, own: mineDays.filter((x) => x.date === date).map(({ name, what, hash }) => ({ name: [name, what, at.find((a) => a.hash === hash)?.say].filter(Boolean).join('，'), hash })), say: gone ? night || '今天的好钟点过了，平常事照常' : /^(办事挑|定好了)/.test(d?.t ?? '') ? '' : d?.t ?? '', /* 钟点右边、定的事上面已写 */ ...(d?.h && !at.length && !gone ? { hour: d.h } : {}) };
  });
  const things = events.map((event): WeekThing => {
    const st = eventState(event, today);
    // 填了生日：约人和今日页「往后几天」同一处挑，两页不打架
    const mine = me.length && event === 'yanke' ? openDays(me, 'ren') : undefined;
    const name = mine ? '约人' : NAME[event] ?? showLabel(EVENT_LIST.find((x) => x.id === event)!.label);
    return {
      event, name, ...(mine ? { own: true as const } : {}),
      days: mine ? mine.map((date) => ({ date, note: '' })) : topDays((often[event] ?? []).filter((d) => (d.date < to && !yearEnd(event, d.date)) || d.top), 3),
      ...(st.next && gap(st.next, today) >= 0 ? { state: `next:${st.next}` } : st.rest && st.last ? { state: `last:${st.last}` } : {}),
    };
  });
  return { from, rows, things };
}
