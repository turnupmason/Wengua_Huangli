/** 往后一年里的农历生日、神诞落在公历哪天（D-0038 第四节；第十轮 p36-6、p20-3）。农历按表算（lunarLite.ts）。 */
import { dayCn, lunarOf, lunarToSolar, MON_CN, monthDays } from './lunarLite';
import type { LunarDay } from './remind';
import { SHEN } from './ya';

export { SHEN };

/** 今天起农历 m 月 d 日的下一次；闰月生的按平月，那个月没有三十的取月底（同做七排期）。 */
export function nextLunar(m: number, d: number, today: string): { date: string; lunar: string } {
  const { y } = lunarOf(today);
  for (const ly of [y, y + 1]) {
    const date = lunarToSolar(ly, m, d);
    if (date >= today) return { date, lunar: `${MON_CN[m - 1]}月${dayCn(Math.min(d, monthDays(ly, m)))}` };
  }
  throw new Error('农历日期错误');
}
/** 往后一年的初一、十五（L04-6：原来跟着每天一句只排到一个月后）；pick 给 isYa（ya.ts）是做牙的日子。 */
export function moonDays(today: string, pick: (month: number, day: number) => boolean = (_month, day) => day === 1 || day === 15): LunarDay[] {
  return Array.from({ length: 366 }, (_, i) => new Date(Date.parse(today) + i * 864e5).toISOString().slice(0, 10)).flatMap((date): LunarDay[] => {
    const l = lunarOf(date);
    return pick(l.m, l.d) ? [{ name: '', date, lunar: `${l.m < 0 ? '闰' : ''}${MON_CN[Math.abs(l.m) - 1]}月${dayCn(l.d)}` }] : [];
  });
}
/** 准提十斋日（《玉匣记》）；月小（二十九天）末三日用廿七、廿八、廿九。 */
export const zhaiDays = (days: number) => (days === 30 ? [1, 8, 14, 15, 18, 23, 24, 28, 29, 30] : [1, 8, 14, 15, 18, 23, 24, 27, 28, 29]);
/** 今天起接下来的几个斋日；six：只看六斋日（初八、十四、十五、廿三、月底两天）；only：只看这一个农历日 */
export function nextZhai(today: string, k: number, six = false, only = 0): { date: string; lunar: string }[] {
  const out: { date: string; lunar: string }[] = [];
  for (let i = 0; i < 90 && out.length < k; i++) {
    const date = new Date(Date.parse(today) + i * 864e5).toISOString().slice(0, 10), l = lunarOf(date), n = monthDays(l.y, l.m);
    if (only ? l.d === only : (six ? [8, 14, 15, 23, n - 1, n] : zhaiDays(n)).includes(l.d)) out.push({ date, lunar: dayCn(l.d) });
  }
  return out;
}
/** births：[称呼, 公历生日或「农历5-20」]。years：往后存几年（加到日历的一次存好几年，第十一轮 r37-7）。 */
export const lunarBirthdays = (births: [string, string][], today: string, years = 1): LunarDay[] => births.filter(([, b]) => /^农历\d+-\d+$/.test(b) || (/^\d{4}-\d{2}-\d{2}$/.test(b) && b <= today)).flatMap(([name, b]) => {
  const l = b.startsWith('农') ? b.slice(2).split('-').map(Number) : ((x) => [Math.abs(x.m), x.d])(lunarOf(b));
  const out: LunarDay[] = [];
  for (let from = today; out.length < years;) {
    const n = nextLunar(l[0], l[1], from);
    out.push({ name, ...n });
    from = new Date(Date.parse(`${n.date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  }
  return out;
}).sort((a, b) => a.date.localeCompare(b.date));

export const shenDays = (names: string[], today: string): LunarDay[] => SHEN.filter(([n]) => names.includes(n)).flatMap(([name, ds]): LunarDay[] => [...ds.map(([m, d, what]) => ({ name, ...nextLunar(m, d, today), ...(what ? { what } : {}) })), ...(name === '财神' ? [{ name, ...nextLunar(1, 5, today), what: '迎财神' }] /* 各地最常见的习俗，不出《玉匣记》（shendan.ts jieCaishen；r33-4） */ : [])]);
export { MON_CN, dayCn } from './lunarLite';
