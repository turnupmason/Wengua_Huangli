/**
 * 做七排期（D-0021 第 29 条，第四轮 F-36）：按常见算法，过世当天算第一天，每七天一七（头七＝第 7 天……七七＝第 49 天），
 * 百日＝第 100 天。只排日期，不择日、不判吉凶。各地算法不同（有的从第二天算起，现代也有缩成二十四天的），页面另写明。
 * D-0022 第 39 点（I-20）：加周年、三周年，按农历过世那天（闰月按同号的平月；那个月没有这一天取月底）。
 */
import { Lunar, LunarMonth, Solar } from 'lunar-javascript';

import { icsCalendar, type IcsDay } from './ics';
import { NAMES, ZUOQI_LABELS } from './zuoqiLabels';
export { ZUOQI_LABELS, zuoqiCaution } from './zuoqiLabels';

/** note：周年、三周年的算法说明（第六轮 I-14：「第 356 天」像算错、三周年差一天，要写明按农历、取月底）。 */
export interface ZuoqiDay { label: string; day: number; date: string; note?: string }

const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
/** 农历满 n 年的那一天（公历 YYYY-MM-DD）与说明。 */
function lunarYears(death: string, n: number): { date: string; note: string } {
  const [y, m, d] = death.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const mo = LunarMonth.fromYm(l.getYear() + n, Math.abs(l.getMonth()));
  const short = l.getDay() > mo.getDayCount();
  return {
    date: Lunar.fromYmd(mo.getYear(), mo.getMonth(), Math.min(l.getDay(), mo.getDayCount())).getSolar().toYmd(),
    note: `按农历过世那天算${short ? `；那年农历${MON[Math.abs(l.getMonth())]}月只有 ${mo.getDayCount()} 天，取月底` : ''}`,
  };
}

/** death：公历 YYYY-MM-DD。返回头七到七七、百日、周年、三周年，date 同样是 YYYY-MM-DD。 */
export function zuoqi(death: string): ZuoqiDay[] {
  const t0 = Date.parse(`${death}T00:00:00Z`);
  const at = (day: number) => new Date(t0 + (day - 1) * 86400000).toISOString().slice(0, 10);
  const nth = (date: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - t0) / 86400000) + 1;
  const years = ([['周年', 1], ['三周年', 3]] as const).map(([label, n]) => { const { date, note } = lunarYears(death, n); return { label, day: nth(date), date, note }; });
  return [...[...NAMES.map((label, i) => ({ label, day: (i + 1) * 7 })), { label: '百日', day: 100 }].map((x) => ({ ...x, date: at(x.day) })), ...years];
}

/** 下一个忌日（农历过世那天，每年一次）。 */
export function nextJi(death: string, today: string): { date: string; note: string } {
  for (let n = Math.max(1, Number(today.slice(0, 4)) - Number(death.slice(0, 4)) - 1); ; n++) { const x = lunarYears(death, n); if (x.date >= today) return x; }
}

/** 还没到的几次。过了周年、没到三周年的，中间那年的忌日也在里头（忌日每年一次）；三周年也过了的只有下一个忌日。 */
export function zuoqiAhead(days: ZuoqiDay[], death: string, today: string): ZuoqiDay[] {
  const rest = days.filter((x) => x.date >= today), ji = nextJi(death, today);
  return rest.some((x) => x.date === ji.date) ? rest : [{ label: '忌日', day: 0, ...ji }, ...rest];
}

/** 「撞七」：七次做七里，落在农历初七、十七、廿七的那几次（民间说法，各地讲究不一；只点出来，不论好坏）。 */
export const zhuangQi = (days: ZuoqiDay[]): ZuoqiDay[] =>
  days.slice(0, 7).filter((x) => Solar.fromYmd(...(x.date.split('-').map(Number) as [number, number, number])).getLunar().getDay() % 10 === 7);

/** 不带时区的全天日历。以现有排期为准，农历周年不能用公历按年重复。第十轮 p19-13：每个日子前一天晚上提醒（写法共用 ics.ts）。 */
/** who：称呼（选填，第八轮二 pick#15），日历条目写「奶奶头七」；去掉 iCalendar 的分隔符。 */
export function zuoqiIcs(days: ZuoqiDay[], who = ''): IcsDay[] {
  const name = who.replace(/[\\,;\r\n]/g, '').slice(0, 8);
  return days.map((day) => {
    const key = day.label === '忌日' ? 'ji' /* 三周年过了的，放下一个忌日 */ : ZUOQI_LABELS.indexOf(day.label);
    if (key === -1) throw new Error('排期格式错误');
    return { title: name + day.label, date: day.date, uid: `zuoqi-${day.date.replace(/-/g, '')}-${key}` };
  });
}
export const zuoqiCalendar = (days: ZuoqiDay[], now = new Date(), who = ''): string => icsCalendar(zuoqiIcs(days, who), now);
