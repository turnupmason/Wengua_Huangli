/** 提醒页「定好的日子」导出：每一天带上那件事的好时辰（第十一轮 r02-4：原来只有日期，会员算出来的时辰没带走）。没开通、断网的照旧只有日子。 */
import { chosenZone, nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { calAm, calTimes, calUrl } from '../domain/calTimes';
import { hourPlan, NO_HOUR } from '../domain/decisive';
import type { IcsDay } from '../domain/ics';
import { FAR_DAYS } from '../domain/countdown';
import { prepOf } from '../domain/nextThing';
import { fetchBasis } from './api';
import type { Jia } from './jia';
import { clockOf } from '../domain/drive';
import { goAt } from './drive';
import { thenOf } from './nextAsk';
import { pickDefaults } from './pickArgs';
import { hourSay } from './homePlan';
import { daysTo, type Coming } from './picked';

export const pickedIcs = (picks: Pick<Coming, 'name' | 'date' | 'event' | 'hash'>[], jia: Jia): Promise<IcsDay[]> => Promise.all(picks.map(async ({ name, date, event, hash }) => {
  const today = nowClock().day;
  // 要备的事：提前 7 天响一次，立碑、婚礼、搬家这类要早备的再提前 45 天（L06-A）；已经过了的不排
  const prep = prepOf(name, event);
  const ahead = [prep?.d90 ? 90 : 0, prep?.far ? FAR_DAYS : 0, prep ? 7 : 0].filter((n) => n && n < daysTo(date, today));
  const day: IcsDay = { title: name, date, url: event ? calUrl(event, date, name) : `${shareBase()}${hash}`, ...(ahead.length ? { ahead } : {}), then: thenOf({ name, date, event }) };
  if (!event || name === '领证' || NO_HOUR.has(event)) return day;
  const go = event === 'chuxing' && goAt(date); // 自己定了几点走的，日历里就写那个点
  if (go) return { ...day, note: `${clockOf(go)}出发`, ...(go.endsWith(':00') && go < '23' ? { at: [+go.slice(0, 2), +go.slice(0, 2) + 1] as [number, number] } : {}) };
  const { couple, zhu } = pickDefaults(event, jia, today);
  const b = await fetchBasis(date, event, couple, zhu).catch(() => null);
  if (!b?.hours) {
    // 十二个时辰是会员的；免费也有的那一段钟点照写
    const say = await hourSay({ event, name, date });
    const m = /^钟点挑(.时（(\d+)–(\d+) 点[^）]*）)$/.exec(say);
    return calAm({ ...day, ...(m ? { hours: m[1], ...(+m[2] >= 5 && !chosenZone() ? { at: [+m[2], +m[3]] as [number, number] } : {}) } : {}) }, event, name);
  }
  const { ban, win } = hourPlan(event, b.judged?.cautions, b.hours, couple);
  return calAm({ ...day, ...calTimes(date, b.hours, ban, win) }, event, name);
}));
