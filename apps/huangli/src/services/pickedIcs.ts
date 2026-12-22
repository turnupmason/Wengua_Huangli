/** 提醒页「定好的日子」导出：每一天带上那件事的好时辰（第十一轮 r02-4：原来只有日期，会员算出来的时辰没带走）。没开通、断网的照旧只有日子。 */
import { nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { calTimes } from '../domain/calTimes';
import { hourPlan } from '../domain/decisive';
import type { IcsDay } from '../domain/ics';
import { fetchBasis } from './api';
import type { Jia } from './jia';
import { pickDefaults } from './pickArgs';
import type { Coming } from './picked';

export const pickedIcs = (picks: Pick<Coming, 'name' | 'date' | 'event' | 'hash'>[], jia: Jia): Promise<IcsDay[]> => Promise.all(picks.map(async ({ name, date, event, hash }) => {
  const day: IcsDay = { title: name, date, url: `${shareBase()}${hash}` };
  if (!event || name === '领证' || /^(yanke|manyue|bairi)$/.test(event)) return day;
  const { couple, zhu } = pickDefaults(event, jia, nowClock().day);
  const b = await fetchBasis(date, event, couple, zhu).catch(() => null);
  if (!b?.hours) return day;
  const { ban, win } = hourPlan(event, b.judged?.cautions, b.hours, couple);
  return { ...day, ...calTimes(date, b.hours, ban, win) };
}));
