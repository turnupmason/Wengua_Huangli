// 今日页「接着看」推哪天：和点进去「选日子」那张卡同一份预告，不另算（D-0042 r14-2：只领证的只推上班日，推的那天没过之前不变）
import type { EventId } from '../domain/almanacShared';
import { plus } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { Near } from '../domain/nearBest';
import { ZANG_EV } from '../domain/calendarShare';
import { cardBase, cutBefore, nearBetter, type CardOpts } from '../domain/pickCard';
import { fetchOften, fetchTeaser, type Teaser } from './api';
import { springSkip } from '../domain/nearBest';
import { holidayDefault } from './holidayRegion';
import { LITTLE } from '../domain/homeSay';
import { hitsZhi, noLittle } from './digest';
import { openDates, sangReady } from './homeLine';
import { expecting, familyGz, jiaDue, PARTNER_EV, partnersHit, type Jia } from './jia';
import { orderOf } from './order';
import { pickDefaults, readLocal, saidOf, WORK_FIRST } from './pickArgs';

/** 日子是别人定的：只请人记下来，不推哪天（D-0042 L01-6）。 */
export const WHICH_DAY: Partial<Record<EventId, string>> = { kaoshi: '哪天考？记下来', qiuyi: '哪天去看病？记下来' };
/** 接着看的是领证还是办婚礼。 */
export const certAhead = (e: EventId) => e === 'jiaqu' && readLocal<boolean>('huangli.lingzheng') === true;

/** 婚床：婚礼定了的，安床只看婚礼前一个月里的，冲新人属相的那几天先让开（N04-2～5）。wed 是婚礼哪天。 */
export interface BedSpan { wed: string; from: string; to: string; /** 冲新人的：哪天冲谁 */ hit: Record<string, string> }
export function bedSpan(jia: Jia, today: string): BedSpan | undefined {
  const wed = openDates(today).find((x) => x.event === 'jiaqu' && x.name !== '领证' && x.date > today)?.date;
  if (!wed) return;
  const { bride, groom } = pickDefaults('jiaqu', jia, today).couple ?? {};
  const days = Array.from({ length: 30 }, (_, i) => plus(wed, i - 30)).filter((d) => d >= today);
  if (days[0] > plus(today, 330)) return; // 预告最远问到这天
  return { wed, from: days[0], to: plus(wed, -1), hit: Object.fromEntries(days.flatMap((d) => { const z = CHONG(dayGz(d)[1]); const who = [z === bride && '新娘', z === groom && '新郎'].filter(Boolean).join('、'); return who ? [[d, who]] : []; })) };
}

export { moveFrom, setWorkDays, WORK, workDays, workText } from './reno';
/** 不当「最好」「最近」推的几天（天数照数，等级不动），首页、选日子同一份：除夕到初三让开（过年办的、丧事除外），婚床躲开冲新人的，装修躲开放假天（邻居在家）和冲家里人的（N24-5）。off：那天放不放假。 */
export const skipDays = (e: EventId, from: string, jia: Jia, today: string, off: (d: string) => boolean, bed?: BedSpan): string[] | undefined => {
  if (bed) return Object.keys(bed.hit);
  // 快生的那三周到出月子，不推人装床、搬家（r40-新1：预产期 1 月 25 日，推 1 月 23 日装婴儿床）；自己要看那天，等级照旧
  const due = (e === 'anchuang' || e === 'banjia') && jia.pregnant ? jiaDue(jia, today) : undefined;
  if (due) return Array.from({ length: 62 }, (_, i) => plus(due, i - 21)).filter((d) => d >= from);
  if (e !== 'zhuangxiu') {
    const ding = e === 'jiaqu' ? openDates(today).find((x) => x.event === 'dinghun')?.date : undefined; // 定了订婚的，婚礼从订婚以后推（N25f-5）
    const spring = ZANG_EV.has(e) /* 丧事等不得 */ ? undefined : springSkip(e, from, 400) /* 选日子从这个月 1 日数起：十二月里只数 62 天，数不到二月的过年，推了正月初三（N23f-2） */;
    // 考试、手术、婚礼那天（和考前一天）不推去理发、约饭：首页小格、「往后几天」、理发页同一天（31d-1、r06-32-2）
    const big = LITTLE.has(e) ? [...openDates(today).flatMap((x) => [plus(x.date, -1), x.date]), ...Array.from({ length: 62 }, (_, i) => plus(from, i))].filter((d, i, all) => d >= from && all.indexOf(d) === i && noLittle(today, d, e)) : [];
    const hit = LITTLE.has(e) ? '' : hitsZhi(e, today); // 签约、出远门：冲「你」的那天，首页写着「大事另挑」（N24f-2）
    if (hit) big.push(...Array.from({ length: 400 }, (_, i) => plus(from, i)).filter((d) => dayGz(d)[1] === hit));
    if (ding && ding >= from) big.push(...Array.from({ length: 58 }, (_, i) => plus(from, i)).filter((d) => d <= ding));
    return big.length ? [...new Set([...(spring ?? []), ...big])] : spring;
  }
  const zhis = new Set(familyGz(jia, today).map(([, gz]) => gz[1]));
  return Array.from({ length: 62 }, (_, i) => plus(from, i)).filter((d) => off(d) || zhis.has(CHONG(dayGz(d)[1])));
};
/** 开业、签约、动工冲到合伙人的那几天（只是少推，等级不动，r20-30-3）：问预告时和上面那几天一起交上去。 */
export const withPals = (skip: string[] | undefined, e: EventId, from: string, jia: Jia, place?: string): string[] | undefined => {
  if (!PARTNER_EV.has(e)) return skip;
  const hit = Array.from({ length: 400 }, (_, i) => plus(from, i)).filter((d) => { const gz = dayGz(d); return partnersHit(jia, e, place, `?${CHONG(gz[1])}`, gz).length > 0; });
  return hit.length ? [...new Set([...(skip ?? []), ...hit])].slice(0, 62) : skip;
};
/** 往后最早的好日子，后面有更好的一起给（nearSay 写成「最近 …，更好的 …」）；一年里都没有的、等不了几个月的事，给最近能办的「平」。要对方上班的事不推放假那天。from：从哪天起找（宝宝满月）。 */
/** 好日子在半个月以后的面试、科目考试：让他挑的多半就这一两周，给这两周里头一个「平」的上班日（r22f-3：HR 问下周哪天，它答 3月18日）；没有给空。 */
export async function soonFlat(today: string, e: EventId, jia: Jia): Promise<string> {
  const { couple, zhu } = pickDefaults(e, jia, today), { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const days = (await Promise.all([1, 8].map((n) => fetchOften(plus(today, n), 7, [{ e, couple, zhu }])))).flatMap((x) => x.days);
  return days.find((d) => d.tiers[0]?.tier === '平' && isOfficeDay(d.date, publishedHoliday(d.date, holidayDefault() || 'cn')))?.date ?? '';
}
export async function aheadDay(today: string, e: EventId, jia: Jia, from0 = today, ask: typeof fetchTeaser = fetchTeaser, any = false): Promise<Near | null> {
  if (WHICH_DAY[e] && !any) return null;
  const { couple, zhu } = pickDefaults(e, jia, today);
  if (e === 'jiaqu' && !couple) return null;
  if (LITTLE.has(e)) await sangReady(today);
  const bed = e === 'anchuang' ? bedSpan(jia, today) : undefined, from = bed?.from ?? from0;
  // 有先后的一串事：开业定了的，装修推在开业以前（34j-1，和选日子页同一处）
  const { lo, hi } = orderOf(e, certAhead(e) ? '领证' : saidOf(e), '', today), to = bed?.to ?? hi?.to, start = lo && lo.from > from && (!to || lo.from <= to) ? lo.from : '';
  if (to && to < from) return null;
  const work = WORK_FIRST.has(e) || e === 'kaoshi'; // 能自己约的面试、科目考试都在上班日（r30b-1：推了个周日）
  const place = holidayDefault() || 'x', month = (start || from).slice(0, 7);
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(e); // 同选日子页
  const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const hol = (d: string) => publishedHoliday(d, holidayDefault() || 'cn');
  const skip0 = withPals(skipDays(e, from, jia, today, (d) => !!hol(d) && !hol(d)!.work, bed), e, from, jia);
  const skip = start ? [...Array.from({ length: Number(start.slice(8)) - 1 }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`), ...(skip0 ?? [])].slice(0, 62) : skip0;
  const get = (scope: 'now' | 'year') => ask(month, e, from, couple, zhu, preg, preg ? jiaDue(jia) : undefined, scope, certAhead(e) ? place : undefined, work ? place : undefined, skip, to).then((t) => (start ? cutBefore(t, start) : t));
  let t: Teaser = await get('now');
  const office = work ? (d: string) => isOfficeDay(d, hol(d)) : undefined, weekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0 && !hol(d)?.work;
  const o: CardOpts = { month, today, weekend, ...cardBase(e, from), ...(skip ? { skip } : {}), ...(office ? { office } : {}), ...(e === 'kaoshi' ? { onlyWork: true } : {}) /* 周日没人面试（r30c-1、r22c-2） */ }, d0 = (t.lead ?? t.best)?.date;
  // 这个月没有的、有好日子却不是上班日（周末）的，再问往后一年，和选日子页同一个条件
  if (!t.top || (office && d0 && !office(d0) && !t.office) || (o.guest && d0 && !weekend(d0) && !t.weekend)) t = { ...t, year: (await get('year')).year };
  return nearBetter(t, o) ?? null;
}

