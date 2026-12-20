import { first, steps } from './startupCalendar.json';

// 从第一个北京日期的日序号还原，和生成时一样只做整数日运算，不经过本地时区。
export const fullMoonDays = new Set([first]);
let day = first;
for (const step of steps) {
  day += step === '1' ? 30 : 29;
  fullMoonDays.add(day);
}
