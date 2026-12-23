/**
 * 约人挑哪天：首页「往后几天」、「这一周」、搜「约会」都从这里取。
 * 存了 TA 的说约 TA，和「今天和 TA」同一天（N17-6）；没存的照自己那格「和人」。
 */
import { duoDays } from '../domain/duo';
import { openDays, type ForMe } from '../domain/forMe';
import { awayDays } from '../domain/homeSay';
import { comingDates } from './picked';
import { forMeDays } from './forMe';
import { closeTa } from './ta';

/** 出门在外的那几天（连去、回两天）不劝约人（r25d-1）。 */
export const outOn = (d: string): boolean => { const own = comingDates(''); return own.some((x) => x.event === 'chuxing' && x.date === d) || awayDays(own).some(([a, b]) => d >= a && d <= b); };
/** me：本人从今天起 8 天的四格。days 里有今天的，今天就合适；best 两人都顺的那几天，没存 TA 的没有。 */
export async function meetOf(all: ForMe[]): Promise<{ name: string; days: string[]; best: string[] }> {
  const ta = closeTa(), me = all.filter((x) => !outOn(x.date));
  if (!ta || !me.length) return { name: '约人', days: openDays(me, 'ren'), best: [] };
  const b = await forMeDays(ta.birth, all[0].date, all.length, {}); // TA 不套我家的生肖、坐向
  const xs = duoDays(me, b);
  return { name: `约${ta.name}`, days: xs.map((x) => x.d), best: xs.filter((x) => x.best).map((x) => x.d) };
}
