/**
 * 推荐的这天另有一样不便时，后面接一句「介意的用哪天」：公共假日约不到人。只加这一句，推荐哪天、等级、先后都不动（D-0024 第 24 条：逢法定假日照排）。
 * 选日子、日课单同一份。
 */
import { isGood, sujiDay, tierOf, type AlmanacJudgedData, type EventId } from './almanacShared';

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
type Day = Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'>;

/** 要约别人上班才办得成的事：办手续、请工人（第十轮 p18-N1）。 */
export const NEEDS_WORK: ReadonlySet<EventId> = new Set<EventId>(['qiyue', 'maifang', 'shangren', 'zhuangxiu', 'dongtu', 'xiuzao', 'xiuchu', 'gaiwu', 'shangliang', 'pingji', 'zhuqiang', 'jiama', 'dingsang', 'shuzhu', 'kaigou', 'chuanjing', 'chaiwu', 'nibi', 'anmen', 'anji', 'shangshu', 'susong', 'yangzi', 'shoufeng']);
/** 要到窗口递材料、登记的：放假、周末没人收。 */
export const AT_WINDOW: ReadonlySet<EventId> = new Set<EventId>(['shangshu', 'susong', 'yangzi']);
type Hol = { name: string; work?: boolean } | null | undefined;
/** 推荐的 top 逢公共假日时，离它最近的一个上班日（「次吉」以上、不逢俗忌；周末不算，调休上班算）；不是假日、没有这样的日子给 undefined。 */
export function workAlt<T extends Day>(days: T[], top: Day | undefined, event: EventId | null | undefined, holOf: (d: string) => Hol): T | undefined {
  const h = top && holOf(top.date);
  if (!top || !event || !NEEDS_WORK.has(event) || !h || h.work) return undefined;
  const at = Date.parse(top.date);
  const office = (d: string) => ((x) => (x ? !!x.work : ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())))(holOf(d));
  return days.filter((d) => d.date !== top.date && office(d.date) && isGood(d) && tierOf(d) !== '平' && !sujiDay(d.cautions))
    .sort((a, b) => Math.abs(Date.parse(a.date) - at) - Math.abs(Date.parse(b.date) - at))[0];
}
/** 「约不到人的看12月29日（次吉）」。 */
export const workSay = (d: Day | undefined, event?: string | null) => (d ? `${AT_WINDOW.has(event as EventId) ? '要上班日办的' : '约不到人的'}看${md(d.date)}（${tierOf(d)}）` : '');

/** 这天是清明（开业、搬家这类喜事民间少办）。后面接的那句用 decisive.ts 的 qingSay。 */
export const isQing = (d?: Pick<AlmanacJudgedData, 'cautions'>) => !!d?.cautions.some((c) => c.startsWith('民间习俗：清明'));
