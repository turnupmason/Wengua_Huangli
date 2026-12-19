/**
 * 做七排期（D-0021 第 29 条，第四轮 F-36）：按常见算法，过世当天算第一天，每七天一七（头七＝第 7 天……七七＝第 49 天），
 * 百日＝第 100 天。只排日期，不择日、不判吉凶。各地算法不同（有的从第二天算起，现代也有缩成二十四天的），页面另写明。
 * D-0022 第 39 点（I-20）：加周年、三周年，按农历过世那天（闰月按同号的平月；那个月没有这一天取月底）。
 */
import { Lunar, LunarMonth, Solar } from 'lunar-javascript';

const NAMES = ['头七', '二七', '三七', '四七', '五七', '六七', '七七'];
/** 做七排期里每一次的叫法（从做七点到选日子时带在地址里，fix14 K12）。 */
export const ZUOQI_LABELS = [...NAMES, '百日', '周年', '三周年'];
/** 做七的日子按过世的日子数，是定的（fix14 K12，x9：头七不能「另挑日子」）：选日子当天加这一句，等级照存、只帮着挑时辰。 */
export const zuoqiCaution = (label: string) => `这天是${label}：做七的日子按过世的日子数，是定的，照常办，不必另挑日子，下面帮你挑时辰；下面的等级是给另外择日办的人看的`;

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

/** 不带时区的全天日历。以现有排期为准，农历周年不能用公历按年重复。 */
/** who：称呼（选填，第八轮二 pick#15），日历条目写「奶奶头七」；去掉 iCalendar 的分隔符。 */
export function zuoqiCalendar(days: ZuoqiDay[], now = new Date(), who = ''): string {
  const name = who.replace(/[\\,;\r\n]/g, '').slice(0, 8);
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const compact = (d: string) => d.replace(/-/g, '');
  const rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wengua Labs//Huangli//ZH', 'CALSCALE:GREGORIAN'];
  for (const day of days) {
    const key = ZUOQI_LABELS.indexOf(day.label);
    if (key < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) throw new Error('排期格式错误');
    const start = compact(day.date);
    const end = new Date(Date.parse(day.date + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    rows.push(
      'BEGIN:VEVENT', 'UID:zuoqi-' + start + '-' + key + '@wengualabs.com', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + start, 'DTEND;VALUE=DATE:' + compact(end),
      'SUMMARY:' + name + day.label, 'CLASS:PRIVATE', 'TRANSP:TRANSPARENT', 'END:VEVENT',
    );
  }
  return [...rows, 'END:VCALENDAR', ''].join('\r\n');
}
