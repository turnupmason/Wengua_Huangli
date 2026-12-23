/**
 * 约人挑哪天：首页「往后几天」、「这一周」、搜「约会」都从这里取。
 * 存了 TA 的说约 TA，和「今天和 TA」同一天（N17-6）；没存的照自己那格「和人」。
 */
import { duoPick } from '../domain/duo';
import { openDays, type ForMe } from '../domain/forMe';
import { forMeDays } from './forMe';
import { readTa } from './ta';

/** me：本人从今天起 8 天的四格。days 里有今天的，今天就合适。 */
export async function meetOf(me: ForMe[]): Promise<{ name: string; days: string[] }> {
  const ta = readTa();
  if (!ta || !me.length) return { name: '约人', days: openDays(me, 'ren') };
  const b = await forMeDays(ta.birth, me[0].date, me.length, {}); // TA 不套我家的生肖、坐向
  return { name: `约${ta.name}`, days: [duoPick(me.slice(0, 1), b.slice(0, 1)), duoPick(me.slice(1), b.slice(1))].filter(Boolean) };
}
