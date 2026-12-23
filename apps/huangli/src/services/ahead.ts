// 今日页「接着看」推哪天：和点进去「选日子」那张卡同一份预告，不另算（D-0042 r14-2：只领证的只推上班日，推的那天没过之前不变）
import type { EventId } from '../domain/almanacShared';
import type { Near } from '../domain/nearBest';
import { cardRows, nearBetter, SOON_EV } from '../domain/pickCard';
import { fetchTeaser, type Teaser } from './api';
import { holidayDefault } from './holidayRegion';
import { expecting, jiaDue, leadBirth, type Jia } from './jia';
import { pickDefaults, readLocal, WORK_FIRST } from './pickArgs';

/** 日子是别人定的：只请人记下来，不推哪天（D-0042 L01-6）。 */
export const WHICH_DAY: Partial<Record<EventId, string>> = { kaoshi: '哪天考？记下来，前一晚说一声', qiuyi: '哪天去看病？记下来，前一晚说一声' };
/** 接着看的是领证还是办婚礼。 */
export const certAhead = (e: EventId) => e === 'jiaqu' && readLocal<boolean>('huangli.lingzheng') === true;

/** 往后最早的好日子，后面有更好的一起给（nearSay 写成「最近 …，更好的 …」）；一年里都没有的、等不了几个月的事，给最近能办的「平」。要对方上班的事不推放假那天。from：从哪天起找（宝宝满月）。 */
export async function aheadDay(today: string, e: EventId, jia: Jia, from = today, ask: typeof fetchTeaser = fetchTeaser): Promise<Near | null> {
  if (WHICH_DAY[e]) return null;
  const { couple, zhu } = pickDefaults(e, jia, today);
  if (e === 'jiaqu' && !couple) return null;
  const place = holidayDefault() || 'x', month = from.slice(0, 7);
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(e); // 同选日子页
  const birth = e === 'titou' ? leadBirth(jia) : undefined;
  const skip = birth ? (await import('./goodDays')).hairSkip(from, 62, birth) : undefined;
  const get = (scope: 'now' | 'year') => ask(month, e, from, couple, zhu, preg, preg ? jiaDue(jia) : undefined, scope, certAhead(e) ? place : undefined, WORK_FIRST.has(e) ? place : undefined, skip);
  let t: Teaser = await get('now');
  if (!t.top) t = { ...t, year: (await get('year')).year };
  const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const work = WORK_FIRST.has(e) ? (d: string) => isOfficeDay(d, publishedHoliday(d, holidayDefault() || 'cn')) : undefined;
  const o = { month, today, weekend: () => false, ...(work ? { office: work } : {}), ...(SOON_EV.has(e) ? { soon: from } : {}) };
  const all = cardRows(t, o).map((r) => r.day), rows = all.filter((d) => !work || work(d.date)), ok = rows.filter((d) => d.tier !== '平');
  // 等不了的事头一行就是「平」：最近能办的在前，更好的在后
  if (o.soon && rows[0]?.tier === '平') return { d: rows[0].date, t: '平', ...(ok[0] ? { best: { d: ok[0].date, t: ok[0].tier } } : {}) };
  const day = ok[0] ?? rows[0] ?? all[0];
  return nearBetter(t, o) ?? (day ? { d: day.date, t: day.tier } : null);
}
