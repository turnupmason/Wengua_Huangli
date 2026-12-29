/** 首屏「好时辰」那一行的短写法，测试共用：挑哪几个取 goodHours.ts，写法取 todayShare.ts。 */
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { goodHours } from '../src/domain/goodHours';
import { hoursShort } from '../src/domain/todayShare';
export { todayHoursPick } from '../src/domain/goodHours';
export const todayHoursShort = (hours: ZiliaoHour[]) => { const g = goodHours(hours); return g.good.length ? `好时辰：${hoursShort(g.good, g.level)}` : undefined; };
