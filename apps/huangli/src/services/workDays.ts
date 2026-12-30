/** 装修工期几天：没说过按 60 天。 */
import { readAsk } from './answers';

/** 没说过工期的，一律按这么多天（日课单的排期也用它，盲审五 w57m-13）。 */
export const WORK0 = 60;
/** 装修大约多久（天）：搬家页、自家的日课单同一个数，改一处两处都跟着（N24f-1）。 */
export const WORK = [30, 60, 90, 120, 180];
export const workDays = (): number => { const n = Number(readAsk()['工期']); return WORK.includes(n) ? n : WORK0; };
