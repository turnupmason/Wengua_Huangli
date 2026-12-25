/**
 * 过年安排（D-0042 第六节第 2 条）：腊八到元宵，每天是公历几号、照老习俗做什么。不判吉凶，日子由习俗定。
 * 说法都取 season.ts，和提醒、我们家的一年同一份；初三、初七、初九与今日页节俗栏（server/today-extra.ts JIESU）同一说法，测试核对。
 * 带历法库，按需加载。
 */
import { Solar } from 'lunar-javascript';
import './lunarCache';
import { gap, lunarToSolar, mdOf, plus, weekOf } from './familyDays';
import { seasonHour, seasons, type Season } from './season';

/** spring：正月初一；eve：除夕；open：冬至到元宵，首页给入口（N34-3：腊月才给，买票、请假、寄东西都晚了）；rows：腊八到元宵，含已经过了的。 */
export interface Guonian { spring: string; eve: string; open: boolean; rows: Season[] }
/** 正在过的、或下一个年。元宵一过就换下一年。zao：家里哪天送灶，同 seasons()。 */
const memo = new Map<string, Guonian>(); // 今日页每翻一天要问好几遍，问的都是同一个今天
export function guonian(today: string, zao?: '23' | '24'): Guonian {
  const key = `${today}${zao ?? ''}`, hit = memo.get(key);
  if (hit) return hit;
  const [y, m, d] = today.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const ly = l.getYear() + (l.getMonth() === 1 && l.getDay() <= 15 ? 0 : 1);
  const spring = lunarToSolar(ly, 1, 1);
  const from = lunarToSolar(ly - 1, 12, 1);
  const end = lunarToSolar(ly, 1, 15);
  const winter = `${Number(spring.slice(0, 4)) - 1}-12-21`; // 冬至在 12 月 21 到 23 日
  const rows = seasons(from, true, zao).filter((x) => x.date <= end);
  const out = { spring, eve: plus(spring, -1), open: today >= winter && today <= end, rows };
  if (memo.size > 40) memo.clear();
  memo.set(key, out);
  return out;
}
/** 首页入口那一句：下一个日子。 */
/** shop：做生意、做牙的才拿尾牙打头（N19f-6、N22f-8、N33f-3）。 */
export function guonianNext(today: string, zao?: '23' | '24', shop = false): string {
  const g = guonian(today, zao);
  const eve = gap(g.eve, today);
  if (eve > 29) return `除夕还有 ${eve} 天`;
  const s = g.rows.find((x) => x.date >= today && x.key !== 'weiya' /* 做生意的人过的，定过开业的首页另说 */)!;
  const n = gap(s.date, today), w = shop ? g.rows.find((x) => x.key === 'weiya') : undefined, k = w ? gap(w.date, today) : -1;
  // 除夕那个数一路数到底，近的在前（N34f-1、N22f-3）
  if (k >= 0 && k <= 3) return `${k > 1 ? `尾牙还有 ${k} 天` : `${k ? '明天' : '今天'}尾牙`}，除夕还有 ${eve} 天`; // 做生意的就等这天（r18-30-3）
  if (eve > 1 && s.key !== 'chuxi') return n > 1 ? `${s.name.split('，')[0]}还有 ${n} 天，除夕还有 ${eve} 天` : `${n ? '明天' : '今天'}是${s.name}，除夕还有 ${eve} 天`;
  return n > 1 ? `${s.name}还有 ${n} 天` : `${n ? '明天' : '今天'}是${s.name}`;
}
/** 摆什么、先拜谁。只写书上有的（初一据《四民月令》正日，docs/knowledge/suishi/B020）；没有的照实说，不编（N05-6）。 */
const OWN = '摆什么、先拜谁，收进来的古书没写，各家照自己的老规矩。';
export const HOW: Record<string, string> = {
  chuxi: OWN, chujiu: OWN,
  weiya: '拜土地公摆什么：清人笔记《觉轩杂录》写的是纸烛、酒菜，或一只公鸡。尾牙专门怎么摆书上没写，照自己的老规矩。',
  xiaonian: '摆什么：宋人范成大《祭灶词》写的是猪头、两条鱼、豆沙团子和酒；民间再摆一块糖，说是粘住灶君的嘴。',
  chuwu: '书上写的是一大早烧香、放鞭炮迎财神；摆什么没写，照自己的老规矩。',
  kaigong: '开门那天摆什么、先拜谁，收进来的古书没写，照自己店里的老规矩。',
  chuyi: '《四民月令》写的老做法：先祭祖宗、敬上酒，再按长幼坐好，小辈给长辈敬酒贺寿，喝酒从年纪最小的开始。供什么没写，各家照自己的老规矩。',
};
/** 一天的做法带钟点：「拜年、派红包。出门拜年挑 9–11 点。」 */
/** away：人在国外的，除夕带上国内零点是这边几点（N34f-2：日历里那条没有）。 */
export const rowSay = (s: Season, h?: string, away = '') => { const at = seasonHour(s, h); return `${s.what}${at && `${at}。`}${s.key === 'chuxi' && away ? `${away}。` : ''}`; };
/** 发给家人的文字：还没过的每天一行。 */
export const guonianText = (rows: Season[], hours: Record<string, string | undefined>) =>
  ['过年安排（照老习俗）', ...rows.map((s) => `${mdOf(s.date)} ${weekOf(s.date)}，${s.name}：${rowSay(s, hours[s.date])}`)].join('\n');
