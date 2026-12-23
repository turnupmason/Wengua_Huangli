/**
 * 过年安排（D-0042 第六节第 2 条）：腊八到元宵，每天是公历几号、照老习俗做什么。不判吉凶，日子由习俗定。
 * 说法都取 season.ts，和提醒、我们家的一年同一份；初三、初七、初九与今日页节俗栏（server/today-extra.ts JIESU）同一说法，测试核对。
 * 带历法库，按需加载。
 */
import { Solar } from 'lunar-javascript';
import './lunarCache';
import { gap, lunarToSolar, mdOf, plus, weekOf } from './familyDays';
import { seasonHour, seasons, type Season } from './season';

/** spring：正月初一；eve：除夕；open：腊月初一到元宵，首页给入口；rows：腊八到元宵，含已经过了的。 */
export interface Guonian { spring: string; eve: string; open: boolean; rows: Season[] }
/** 正在过的、或下一个年。元宵一过就换下一年。 */
export function guonian(today: string): Guonian {
  const [y, m, d] = today.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const ly = l.getYear() + (l.getMonth() === 1 && l.getDay() <= 15 ? 0 : 1);
  const spring = lunarToSolar(ly, 1, 1);
  const from = lunarToSolar(ly - 1, 12, 1);
  const end = lunarToSolar(ly, 1, 15);
  const rows = seasons(from, true).filter((x) => x.date <= end);
  return { spring, eve: plus(spring, -1), open: today >= from && today <= end, rows };
}
/** 首页入口那一句：下一个日子。 */
export function guonianNext(today: string): string {
  const s = guonian(today).rows.find((x) => x.date >= today)!;
  const n = gap(s.date, today);
  return n > 1 ? `${s.name}还有 ${n} 天` : `${n ? '明天' : '今天'}是${s.name}`;
}
/** 一天的做法带钟点：「拜年、派红包。出门拜年挑 9–11 点。」 */
export const rowSay = (s: Season, h?: string) => { const at = seasonHour(s, h); return `${s.what}${at && `${at}。`}`; };
/** 发给家人的文字：还没过的每天一行。 */
export const guonianText = (rows: Season[], hours: Record<string, string | undefined>) =>
  ['过年安排（照老习俗）', ...rows.map((s) => `${mdOf(s.date)} ${weekOf(s.date)}，${s.name}：${rowSay(s, hours[s.date])}`)].join('\n');
