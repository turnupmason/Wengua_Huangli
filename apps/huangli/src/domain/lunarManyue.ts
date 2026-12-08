import { Lunar, LunarMonth, Solar } from 'lunar-javascript';

// 单独成块：农历库不进首屏（第三轮 M-08），满月行用到时才加载
/** 农历满一个月（有的地方按这天办，第三轮 B-26，只作参考）：农历下个月的同一天；下个月没有这一天取月底。 */
export function lunarManyue(birth: string): string {
  const [y, m, d] = birth.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const nm = LunarMonth.fromYm(l.getYear(), l.getMonth()).next(1);
  return Lunar.fromYmd(nm.getYear(), nm.getMonth(), Math.min(l.getDay(), nm.getDayCount())).getSolar().toYmd();
}
