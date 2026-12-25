/** 装修工期几天：没说过按 60 天。 */
import { readAsk } from './answers';


/** 装修大约多久（天）：没说过的按两个月；搬家页、自家的日课单同一个数，改一处两处都跟着（N24f-1）。 */
export const WORK = [30, 60, 90, 120, 180];
export const workDays = (): number => { const n = Number(readAsk()['工期']); return WORK.includes(n) ? n : 60; };
