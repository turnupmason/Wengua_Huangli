/**
 * 过年安排（D-0042 第六节第 2 条）：腊八到元宵，每天是公历几号、照老习俗做什么。不判吉凶，日子由习俗定。
 * 小年、除夕、初一这些的说法直接取 season.ts；另添的初三、初七、初九与今日页节俗栏（server/today-extra.ts JIESU）同一说法，测试核对。
 * 带历法库，按需加载。
 */
import { Solar } from 'lunar-javascript';
import './lunarCache';
import { gap, lunarToSolar, mdOf, plus, weekOf } from './familyDays';
import { seasonHour, seasons, type Season } from './season';

const MORE: [key: string, name: string, d: number, what: string, hour: string][] = [
  ['chuer', '正月初二', 2, '多在这天回娘家拜年，也有地方在初三、初四。', '出门'],
  ['chusan', '正月初三', 3, '俗称「赤狗日」，台湾、闽南习俗这天不出门拜年访客、不办喜事；广东叫「赤口」，也不去拜年。', ''],
  ['chuqi', '正月初七，人日', 7, '旧说是人的生日，有吃七样菜做的「七宝羹」的习俗。', ''],
  ['chujiu', '正月初九，拜天公', 9, '玉皇诞，福建、台湾、南洋的福建人多在初八夜到初九子时摆供祭拜。', ''],
];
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
  const rows = [...seasons(from), ...MORE.map(([key, name, n, what, hour]): Season => ({ key, name, what, hour, date: lunarToSolar(ly, 1, n) }))]
    .filter((x) => x.date <= end).sort((a, b) => a.date.localeCompare(b.date));
  return { spring, eve: plus(spring, -1), open: today >= from && today <= end, rows };
}
/** 首页入口那一句：下一个日子。 */
export function guonianNext(today: string): string {
  const s = guonian(today).rows.find((x) => x.date >= today)!;
  const n = gap(s.date, today);
  return n > 1 ? `${s.name}还有 ${n} 天` : `${n ? '明天' : '今天'}是${s.name}`;
}
/** 摆什么、先拜谁。只写书上有的（初一据《四民月令》正日，docs/knowledge/suishi/B020）；没有的照实说，不编（N05-6）。 */
const OWN = '摆什么、先拜谁，收进来的古书没写，各家照自己的老规矩。';
export const HOW: Record<string, string> = {
  chuxi: OWN, chujiu: OWN,
  chuyi: '《四民月令》写的老做法：先祭祖宗、敬上酒，再按长幼坐好，小辈给长辈敬酒贺寿，喝酒从年纪最小的开始。供什么没写，各家照自己的老规矩。',
};
/** 一天的做法带钟点：「拜年、派红包。出门拜年挑 9–11 点。」 */
export const rowSay = (s: Season, h?: string) => { const at = seasonHour(s, h); return `${s.what}${at && `${at}。`}`; };
/** 发给家人的文字：还没过的每天一行。 */
export const guonianText = (rows: Season[], hours: Record<string, string | undefined>) =>
  ['过年安排（照老习俗）', ...rows.map((s) => `${mdOf(s.date)} ${weekOf(s.date)}，${s.name}：${rowSay(s, hours[s.date])}`)].join('\n');
