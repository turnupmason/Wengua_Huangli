import { LunarYear, Solar } from 'lunar-javascript';

/**
 * 合寿木上马杀日（《剋择讲义》下册书页 616；1.30.0，D-0026 第 6 条，R-YXJ-1T0-006）：
 * 「巳上起一十、午二十、未三十、申四十，复巳五十……至本岁止；所值之宫次位起正月顺行至本月；月上次位起初一顺行至本日；逢午即上马杀日。
 *  逢闰月须加算，论月份不论节气」——大忌合寿木，修生基不拘。
 * 要实际岁数，服务器不收生日：只在手机上用「我家」存的生日算（虚岁按农历年），犯了在详情标「不能用」，不改服务器的等级。
 * 宫序：巳 0、午 1、未 2、申 3。书例「五十四岁八月十三日」→ 巳、巳、午。10 岁以下书里没说，不判。
 */
export function shangmaAge(birth: string, date: string): number | null {
  const [y, m, d] = date.split('-').map(Number);
  const [by, bm, bd] = birth.split('-').map(Number);
  if (!by || !bm || !bd) return null;
  const l = Solar.fromYmd(y, m, d).getLunar();
  const age = l.getYear() - Solar.fromYmd(by, bm, bd).getLunar().getYear() + 1;
  if (age < 10) return null;
  const pAge = (Math.floor(age / 10) - 1 + (age % 10)) % 4;
  // 本农历年的第几个月（闰月也算一个月）
  const n = LunarYear.fromYear(l.getYear()).getMonthsInYear().findIndex((x: { getMonth(): number }) => x.getMonth() === l.getMonth()) + 1;
  return (pAge + n + l.getDay()) % 4 === 1 ? age : null;
}

/** 选日子详情那一句（只做寿材；生日只在这台设备上用）。 */
export function shangmaSay(event: string, birth: string | undefined, date: string, who = '做寿材的那位'): string {
  if (event !== 'shoumu' || !birth) return '';
  const age = shangmaAge(birth, date);
  return age ? `不能用：这天是${who}（${age} 岁）的上马杀日，《剋择讲义》说大忌做寿材（修生基不拘）。岁数按「我家」存的生日在这台手机上算，生日没有上传。` : '';
}
