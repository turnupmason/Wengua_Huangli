import { Lunar, LunarMonth, Solar } from 'lunar-javascript';

// 单独成块：农历库不进首屏（第三轮 M-08），满月行用到时才加载
/** 这个公历月里有没有正月初四到初八（第六轮 F-76：「过年开市」只在这几天落在本月时说）。 */
export function hasKaishi(month: string): boolean {
  const [y, m] = month.split('-').map(Number);
  const lm = LunarMonth.fromYm(y, 1);
  for (const d of [4, 5, 6, 7, 8]) if (Lunar.fromYmd(lm.getYear(), 1, d).getSolar().toYmd().startsWith(`${y}-${String(m).padStart(2, '0')}`)) return true;
  return false;
}
/** 农历满一个月（有的地方按这天办，第三轮 B-26，只作参考）：农历下个月的同一天；下个月没有这一天取月底。 */
export function lunarManyue(birth: string): string {
  const [y, m, d] = birth.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const nm = LunarMonth.fromYm(l.getYear(), l.getMonth()).next(1);
  return Lunar.fromYmd(nm.getYear(), nm.getMonth(), Math.min(l.getDay(), nm.getDayCount())).getSolar().toYmd();
}
/** 从 from 起半年里的农历初一、十五（第十轮 p20-3：加到手机日历，前一晚提醒）。 */
export function chuyiShiwu(from: string): { date: string; title: string }[] {
  const out: { date: string; title: string }[] = [];
  const [y, m, d] = from.split('-').map(Number);
  let l = Solar.fromYmd(y, m, d).getLunar();
  for (let i = 0; i < 183; i++, l = l.next(1)) {
    if (l.getDay() === 1 || l.getDay() === 15) out.push({ date: l.getSolar().toYmd(), title: `农历${l.getMonthInChinese()}月${l.getDay() === 1 ? '初一' : '十五'}` });
  }
  return out;
}
