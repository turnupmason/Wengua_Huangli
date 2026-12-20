import { Lunar, Solar } from 'lunar-javascript';
import { holidayLookup } from './holidayTables';

export * from './holidayTables';

/** 农历某月某日的公历日期。 */
const lunar = (y: number, m: number, d: number): string => Lunar.fromYmd(y, m, d).getSolar().toYmd();
/** 清明节气当天。 */
const qingming = (y: number): string => Solar.fromYmd(y, 4, 15).getLunar().getJieQiTable()['清明'].toYmd();

/** 完整查询还支持未公布年份的节日估算。 */
export const holidayOf = holidayLookup({ lunar, qingming });
