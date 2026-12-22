// 今日页「接着看」推哪天：和点进去「选日子」那张卡同一份预告，不另算（D-0042 r14-2：只领证的只推上班日，推的那天没过之前不变）
import type { EventId } from '../domain/almanacShared';
import { cardRows } from '../domain/pickCard';
import { fetchTeaser, type Teaser } from './api';
import { holidayDefault } from './holidayRegion';
import { expecting, jiaDue, type Jia } from './jia';
import { pickDefaults, readLocal, WORK_FIRST } from './pickArgs';

/** 日子是别人定的：只请人记下来，不推哪天（D-0042 L01-6）。 */
export const WHICH_DAY: Partial<Record<EventId, string>> = { kaoshi: '哪天考？记下来，前一晚说一声', qiuyi: '哪天去看病？记下来，前一晚说一声' };
/** 接着看的是领证还是办婚礼。 */
export const certAhead = (e: EventId) => e === 'jiaqu' && readLocal<boolean>('huangli.lingzheng') === true;

/** 往后最早的好日子；一年里都没有的，给最近能办的「平」。from：从哪天起找（宝宝满月）。 */
export async function aheadDay(today: string, e: EventId, jia: Jia, from = today, ask: typeof fetchTeaser = fetchTeaser): Promise<{ d: string; t: string } | null> {
  if (WHICH_DAY[e]) return null;
  const { couple, zhu } = pickDefaults(e, jia, today);
  if (e === 'jiaqu' && !couple) return null;
  const place = holidayDefault() || 'x', month = from.slice(0, 7);
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(e); // 同选日子页
  const get = (scope: 'now' | 'year') => ask(month, e, from, couple, zhu, preg, preg ? jiaDue(jia) : undefined, scope, certAhead(e) ? place : undefined, WORK_FIRST.has(e) ? place : undefined);
  let t: Teaser = await get('now');
  if (!t.top) t = { ...t, year: (await get('year')).year };
  const rows = cardRows(t, { month, today, weekend: () => false }).map((r) => r.day);
  const day = rows.filter((d) => d.tier !== '平').sort((a, b) => (a.date < b.date ? -1 : 1))[0] ?? rows[0];
  return day ? { d: day.date, t: day.tier } : null;
}
