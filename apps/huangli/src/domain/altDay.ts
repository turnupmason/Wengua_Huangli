/**
 * 推荐框里「这天另有一样不便，介意的用哪天」：公共假日没人上班、清明少办喜事。只换推荐和说法，等级、列表先后不动。
 * 选日子、日课单、介绍页、专题页同一份。
 */
import { isGood, sujiDay, tierOf, type AlmanacJudgedData, type EventId, type ZongTier } from './almanacShared';

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
type Day = Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'>;

/** 要约别人上班才办得成的事：办手续、请工人（第十轮 p18-N1）。 */
export const NEEDS_WORK: ReadonlySet<EventId> = new Set<EventId>(['qiyue', 'maifang', 'shangren', 'zhuangxiu', 'dongtu', 'xiuzao', 'xiuchu', 'gaiwu', 'chaiwu', 'nibi', 'anmen', 'anji']);
type Hol = { name: string; work?: boolean } | null | undefined;
/**
 * 推荐哪天：list 是已经排好先后的好日子。排第一的逢公共假日时，换成后面第一个上班的日子，off 是让开的那天（旁边用 offSay 说一句）；全是假日就不换。
 * 普通周末不让开（D-0024 第 24 条、D-0038 第 6 条）。
 */
export function workPick<T extends Day>(list: T[], event: EventId | null | undefined, holOf: (d: string) => Hol): { pick?: T; off?: { day: T; name: string } } {
  const off = (d: T) => ((h) => (h && !h.work ? h.name.replace(/，部分州$/, '') : ''))(holOf(d.date));
  const [top] = list;
  const pick = top && event && NEEDS_WORK.has(event) && off(top) ? list.find((d) => !off(d)) : undefined;
  return pick ? { pick, off: { day: top, name: off(top) } } : { pick: top };
}
/** 「1月1日（元旦）也是「次吉」，约得到人也能用」。 */
export const offSay = (r: { pick?: Day; off?: { day: Day; name: string } }) => (r.off ? `${md(r.off.day.date)}（${r.off.name}）${tierOf(r.off.day) === (r.pick && tierOf(r.pick)) ? '也' : ''}是「${tierOf(r.off.day)}」，约得到人也能用` : '');

/** 这天是清明（开业、搬家这类喜事民间少办）。 */
export const isQing = (d?: Pick<AlmanacJudgedData, 'cautions'>) => !!d?.cautions.some((c) => c.startsWith('民间习俗：清明'));
/** 逢清明的，介意的改用后面哪天：下一个「次吉」以上、不逢俗忌的。days 按日期先后（第十轮 p34-5）。 */
export const qingAlt = <T extends Day>(days: T[], d: T): T | undefined => (isQing(d) ? days.find((x) => x.date > d.date && isGood(x) && tierOf(x) !== '平' && !sujiDay(x.cautions)) : undefined);
/** 「4月5日是清明，民间少办喜事，介意的用5月24日（周一）」。 */
export const qingSay = (date: string, alt?: { date: string; tier?: ZongTier }) => `${md(date)}是清明，民间少办喜事${alt ? `，介意的用${md(alt.date)}（周${'日一二三四五六'[new Date(`${alt.date}T00:00:00Z`).getUTCDay()]}）` : '，介意的另挑'}`;
