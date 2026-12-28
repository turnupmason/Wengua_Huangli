/** 往后一年里的农历生日、神诞落在公历哪天（D-0038 第四节；第十轮 p36-6、p20-3）。农历按表算（lunarLite.ts）。 */
import { dayCn, lunarOf, lunarToSolar, MON_CN, monthDays } from './lunarLite';
import type { LunarDay } from './remind';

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

/** 大家常拜的（日子照《玉匣记》诸神诞辰，src/domain/shendanData.ts；测试逐个核对）。书上不是「圣诞」的那天写明是什么日子（六月十九是观音成道、五月十三是关帝降神），不都叫「神诞」。 */
export const SHEN: [string, [number, number, string?][]][] = [
  ['观音菩萨', [[2, 19], [6, 19, '观音菩萨成道日']]], ['关圣帝君', [[5, 13, '关圣帝君降神日'], [6, 23]]], ['财神', [[7, 22]]], ['天妃娘娘（妈祖）', [[3, 23]]], ['土地公', [[2, 2]]], ['玉皇上帝', [[1, 9]]],
  ['文昌帝君', [[2, 3]]], ['灶君', [[8, 3]]], ['药王', [[4, 28]]], ['释迦佛', [[4, 8]]], ['弥勒佛', [[1, 1]]], ['阿弥陀佛', [[11, 17]]], ['地藏王菩萨', [[7, 30]]], ['孔子', [[11, 4]]],
];
export const shenDays = (names: string[], today: string): LunarDay[] => SHEN.filter(([n]) => names.includes(n)).flatMap(([name, ds]): LunarDay[] => [...ds.map(([m, d, what]) => ({ name, ...nextLunar(m, d, today), ...(what ? { what } : {}) })), ...(name === '财神' ? [{ name, ...nextLunar(1, 5, today), what: '迎财神' }] /* 各地最常见的习俗，不出《玉匣记》（shendan.ts jieCaishen；r33-4） */ : [])]);
export { MON_CN, dayCn } from './lunarLite';
