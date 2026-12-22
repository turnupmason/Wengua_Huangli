/**
 * 家里的日子（D-0040 第二节第 4 条、第六节）：农历生日、忌日、结婚领证搬家开业的周年、别的纪念日。填一次，每年算出是公历哪天。
 * 农历的闰月、没有三十的，和 lunarNext.ts、做七排期（zuoqi.ts）同一规则：闰月按平月，没有三十取月底；页面写明那年按哪天。
 * 带历法库，只在用到时按需加载。存取、发给家人在 services/family.ts。
 */
import { Lunar, LunarMonth, Solar } from 'lunar-javascript';
import './lunarCache';
import { CHONG, dayGz } from './ganzhi';
import { nextLunar } from './lunarNext';
import { zuoqi } from './zuoqi';

export type DayKind = 'birth' | 'ji' | 'wed' | 'cert' | 'move' | 'open' | 'other';
/** m、d：生日、忌日是农历，别的是公历。from：公历的那一天，知道年份才有（算第几周年、冲不冲寿星）；只存这台设备，发给家人时不带。 */
export interface FamilyDay { id: string; kind: DayKind; name: string; m: number; d: number; from?: string }
export const isLunar = (k: DayKind) => k === 'birth' || k === 'ji';

const DAY = 864e5;
export const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const gap = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / DAY);
export const weekOf = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
export const mdOf = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const pad = (n: number) => String(n).padStart(2, '0');
const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const lunarOf = (d: string) => Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar();
/** 一、两、三……十二（周年用）。 */
export const cnNum = (n: number): string => (n > 99 ? ` ${n} ` : n === 2 ? '两' : n <= 10 ? ' 一二三四五六七八九十'[n] : n < 20 ? `十${' 一二三四五六七八九'[n - 10]}` : `${' 一二三四五六七八九'[Math.floor(n / 10)]}十${n % 10 ? ' 一二三四五六七八九'[n % 10] : ''}`);
/** 公历满 n 年的那天；2 月 29 日的平年取 28 日（同宝宝周岁）。 */
export const yearsOn = (date: string, n: number) => {
  const y = Number(date.slice(0, 4)) + n;
  return `${y}${date.slice(4) === '-02-29' && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1 ? '-02-28' : date.slice(4)}`;
};
/** 公历那天是农历几月初几（闰月按平月）。 */
export function lunarMd(date: string): { m: number; d: number } {
  const l = lunarOf(date);
  return { m: Math.abs(l.getMonth()), d: l.getDay() };
}
/** 知道农历年月日的，换成公历。 */
export function lunarToSolar(y: number, m: number, d: number): string {
  return Lunar.fromYmd(y, m, Math.min(d, LunarMonth.fromYm(y, m).getDayCount())).getSolar().toYmd();
}

/** 某一年的那一次。title 整句叫法；lunar 那年农历几月初几；note 为什么是这天、第几周年；n 第几年。 */
export interface Occ { date: string; title: string; lunar?: string; note?: string; n?: number }
const WORD: Record<DayKind, string> = { birth: '农历生日', ji: '忌日', wed: '结婚', cert: '领证', move: '搬家', open: '开业', other: '' };
/** 往后 count 次。从 today 起（当天也算）；那件事本身那天不算。 */
export function occurrences(x: FamilyDay, today: string, count = 1): Occ[] {
  const out: Occ[] = [];
  let from = x.from && x.from >= today ? plus(x.from, 1) : today;
  while (out.length < count) {
    if (isLunar(x.kind)) {
      const { date, lunar } = nextLunar(x.m, x.d, from);
      const n = x.from ? lunarOf(date).getYear() - lunarOf(x.from).getYear() : 0;
      const short = x.d === 30 && !lunar.endsWith('三十');
      const leap = x.from && lunarOf(x.from).getMonth() < 0;
      const note = [x.kind === 'ji' && n > 0 && `${cnNum(n)}周年`, short && `那年${MON[x.m]}月没有三十，按${lunar.slice(-2)}过`, leap && `闰${MON[x.m]}月的，按${MON[x.m]}月过`].filter(Boolean).join('，');
      out.push({ date, title: `${x.name}的${WORD[x.kind]}`, lunar, ...(note ? { note } : {}), ...(n > 0 ? { n } : {}) });
      from = plus(date, 1);
    } else {
      const md = `-${pad(x.m)}-${pad(x.d)}`;
      let date = yearsOn(`2000${md}`, Number(from.slice(0, 4)) - 2000);
      if (date < from) date = yearsOn(`2000${md}`, Number(from.slice(0, 4)) - 1999);
      const n = x.from ? Number(date.slice(0, 4)) - Number(x.from.slice(0, 4)) : 0;
      out.push({ date, title: `${x.name}${WORD[x.kind]}${n > 0 ? `${cnNum(n)}周年` : x.kind === 'other' ? '' : '纪念日'}`, ...(date.slice(4) !== md ? { note: '那年没有 2 月 29 日，按 28 日算' } : {}), ...(n > 0 ? { n } : {}) });
      from = plus(date, 1);
    }
  }
  return out;
}
/** 过世还不到百日的：往后的做七、百日（同做七排期）。 */
export const zuoqiAhead = (x: FamilyDay, today: string): Occ[] =>
  x.kind === 'ji' && x.from && gap(today, x.from) < 100 ? zuoqi(x.from).filter((v) => !/周年/.test(v.label) && v.date >= today).map((v) => ({ date: v.date, title: `${x.name}${v.label}`, note: `过世当天算第一天，这是第 ${v.day} 天` })) : [];

/**
 * 生日落在周一到周五的，给一个周末提前过的日子：只往前、不往后（老习俗：过寿赶早不赶晚）。先挑周六；那天冲寿星就换周日；都过去了不提。
 * zhi：寿星属相的地支，不知道就不看冲。忌日不挪，别用在忌日上。
 */
export function weekendBefore(date: string, today: string, zhi = ''): { date: string; say: string } | undefined {
  const w = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (w === 0 || w === 6) return undefined;
  const chong = (d: string) => !!zhi && CHONG(dayGz(d)[1]) === zhi;
  const [sat, sun] = [plus(date, -w - 1), plus(date, -w)];
  const pick = [sat, sun].find((d) => d >= today && !chong(d));
  return pick ? { date: pick, say: `想周末提前过，${pick === today ? '今天就行' : `可以选${mdOf(pick)}（${weekOf(pick)}）`}${pick === sun && chong(sat) ? '，周六那天冲寿星' : ''}` } : undefined;
}
/** 提前几天说：平常 3 天；有周末可以提前过的，周四就说，来得及约人。 */
export const tellOn = (date: string, early?: { date: string }) => [plus(date, -3), ...(early ? [plus(early.date, -2)] : [])].sort()[0];
