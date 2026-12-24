/**
 * 第六轮 M-16：断网取不到月历时，本机先把农历日子与节气画出来（不要服务器的部分）；黄道、诸事不宜、节日简称等要服务器，断网时不画。
 * 格子排法同 server/almanac.ts monthCells：周一开头，前后补齐整周。
 */
import { Solar } from 'lunar-javascript';
import type { AlmanacCellData } from './almanacShared';
import { calendarDates } from './calendarDates';

/** 断网时今日页也写得出农历：「冬月十六」。 */
export const localLunar = (date: string) => ((l) => `${l.getMonthInChinese()}月${l.getDayInChinese()}`)(Solar.fromYmd(...(date.split('-').map(Number) as [number, number, number])).getLunar());

export function localMonthCells(month: string): AlmanacCellData[] {
  return calendarDates(month).map(({ date }) => {
    const [y, m, day] = date.split('-').map(Number);
    const l = Solar.fromYmd(y, m, day).getLunar();
    const jq = l.getJieQi();
    const first = l.getDay() === 1;
    return { date, sub: jq || (first ? `${l.getMonthInChinese()}月` : l.getDayInChinese()), subKind: jq ? 'jq' : first ? 'month' : '', huangdao: false, baishi: false };
  });
}
