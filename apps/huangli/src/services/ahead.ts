// 今日页「接着看」推哪天：和点进去「选日子」那张卡同一份预告，不另算（D-0042 r14-2：只领证的只推上班日，推的那天没过之前不变）
import type { EventId } from '../domain/almanacShared';
import { plus } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { Near } from '../domain/nearBest';
import { cardRows, nearBetter, SOON_EV } from '../domain/pickCard';
import { fetchTeaser, type Teaser } from './api';
import { hairSkip } from '../domain/nearBest';
import { holidayDefault } from './holidayRegion';
import { openDates } from './homeLine';
import { expecting, familyGz, jiaDue, type Jia } from './jia';
import { pickDefaults, readLocal, WORK_FIRST } from './pickArgs';

/** 日子是别人定的：只请人记下来，不推哪天（D-0042 L01-6）。 */
export const WHICH_DAY: Partial<Record<EventId, string>> = { kaoshi: '哪天考？记下来，前一晚说一声', qiuyi: '哪天去看病？记下来，前一晚说一声' };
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

/** 不当「最好」「最近」推的几天（天数照数，等级不动），首页、选日子同一份：理发躲开过年，婚床躲开冲新人的，装修躲开放假天（邻居在家）和冲家里人的（N24-5）。off：那天放不放假。 */
export const skipDays = (e: EventId, from: string, jia: Jia, today: string, off: (d: string) => boolean, bed?: BedSpan): string[] | undefined => {
  if (e === 'titou') return hairSkip(from, 62);
  if (e !== 'zhuangxiu') return bed && Object.keys(bed.hit);
  const zhis = new Set(familyGz(jia, today).map(([, gz]) => gz[1]));
  return Array.from({ length: 62 }, (_, i) => plus(from, i)).filter((d) => off(d) || zhis.has(CHONG(dayGz(d)[1])));
};
/** 往后最早的好日子，后面有更好的一起给（nearSay 写成「最近 …，更好的 …」）；一年里都没有的、等不了几个月的事，给最近能办的「平」。要对方上班的事不推放假那天。from：从哪天起找（宝宝满月）。 */
export async function aheadDay(today: string, e: EventId, jia: Jia, from0 = today, ask: typeof fetchTeaser = fetchTeaser): Promise<Near | null> {
  if (WHICH_DAY[e]) return null;
  const { couple, zhu } = pickDefaults(e, jia, today);
  if (e === 'jiaqu' && !couple) return null;
  const bed = e === 'anchuang' ? bedSpan(jia, today) : undefined, from = bed?.from ?? from0;
  const place = holidayDefault() || 'x', month = from.slice(0, 7);
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(e); // 同选日子页
  const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const hol = (d: string) => publishedHoliday(d, holidayDefault() || 'cn');
  const skip = skipDays(e, from, jia, today, (d) => !!hol(d) && !hol(d)!.work, bed);
  const get = (scope: 'now' | 'year') => ask(month, e, from, couple, zhu, preg, preg ? jiaDue(jia) : undefined, scope, certAhead(e) ? place : undefined, WORK_FIRST.has(e) ? place : undefined, skip, bed?.to);
  let t: Teaser = await get('now');
  if (!t.top) t = { ...t, year: (await get('year')).year };
  const work = WORK_FIRST.has(e) ? (d: string) => isOfficeDay(d, hol(d)) : undefined;
  const o = { month, today, weekend: () => false, ...(work ? { office: work } : {}), ...(SOON_EV.has(e) ? { soon: from } : {}) };
  const all = cardRows(t, o).map((r) => r.day), rows = all.filter((d) => !work || work(d.date)), ok = rows.filter((d) => d.tier !== '平');
  // 等不了的事头一行就是「平」：最近能办的在前，更好的在后
  if (o.soon && rows[0]?.tier === '平') return { d: rows[0].date, t: '平', ...(ok[0] ? { best: { d: ok[0].date, t: ok[0].tier } } : {}) };
  const day = ok[0] ?? rows[0] ?? all[0];
  return nearBetter(t, o) ?? (day ? { d: day.date, t: day.tier } : null);
}
