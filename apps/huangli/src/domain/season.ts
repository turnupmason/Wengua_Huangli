/**
 * 应景的日子（D-0040 第二节第 4 条）：小年到腊八，提前 3 天给一句「这天照老规矩做什么、几点好」。
 * 节俗与今日页节俗栏（server/today-extra.ts JIESU）同一说法，都是民间老习俗，不判吉凶；日子由习俗定，不叫人另挑（D-0039）。
 * 几点用每天一句的「平常办事好时辰」（DigestDay.h），这里不另算。带历法库，按需加载。
 */
import { Solar } from 'lunar-javascript';
import './lunarCache';
import { leftSay } from './countdown';
import { gap, lunarToSolar } from './familyDays';

/** hour：几点好这一句的开头；空的＝这天的事本来就有定时候，what 里写了。 */
export interface Season { key: string; name: string; date: string; what: string; hour: string; /** 白天没有好钟点时照习俗说的 */ usual?: string }
type Row = [key: string, name: string, at: [number, number] | string, what: string, hour?: string, usual?: string];
/** at：农历月日，或节气名。除夕记十二月三十，没有三十的取月底。 */
const ROWS: Row[] = [
  ['laba', '腊八', [12, 8], '喝腊八粥，豆子前一晚先泡上。'],
  ['xiaonian', '北方小年', [12, 23], '送灶君、扫尘。南方多在第二天（廿四）过。送灶在傍晚以后就好，不用另挑时辰。', ''],
  ['xiaonian2', '南方小年', [12, 24], '送灶君、扫尘。北方多在前一天（廿三）过。送灶在傍晚以后就好，不用另挑时辰。', ''],
  ['chuxi', '除夕', [12, 30], '贴春联、拜祖先、吃团年饭、守岁。', '贴春联、拜祖先', '贴春联、拜祖先多在白天，赶在团年饭以前就好，不用另挑时辰'],
  ['chuyi', '大年初一', [1, 1], '拜年、派红包。', '出门拜年', '出门拜年多在上午，不用另挑时辰'],
  ['chuwu', '正月初五', [1, 5], '北方叫「破五」，吃饺子；南方多在这天迎财神、开市。', '迎财神、开门'],
  ['kaigong', '正月初八', [1, 8], '年后开工、开市多在初四到初八，照习俗的日子办就好，不用另挑。', '开门'],
  ['yuanxiao', '元宵', [1, 15], '赏花灯、猜灯谜、吃元宵（汤圆）。'],
  ['longtaitou', '二月二，龙抬头', [2, 2], '北方有理发、吃春饼的习俗。', '理发、出门'],
  ['qingming', '清明', '清明', '扫墓祭祖、踏青。', '上坟'],
  ['duanwu', '端午', [5, 5], '吃粽子、挂艾草菖蒲。'],
  ['qixi', '七夕', [7, 7], '牛郎织女相会的日子，旧俗女子拜七姐、乞巧。'],
  ['zhongyuan', '中元', [7, 15], '祭祖、给先人烧衣，有的地方七月十四就办。', '祭祖'],
  ['zhongqiu', '中秋', [8, 15], '赏月、吃月饼，一家团圆。'],
  ['chongyang', '重阳', [9, 9], '登高、敬老；岭南有这天前后拜山扫墓的习俗。', '登高、上山'],
  ['dongzhi', '冬至', '冬至', '拜祖先，一家人吃团圆饭：北方多吃饺子，江南吃汤圆。《四民月令》里先祭水神，再祭祖宗，再给长辈敬酒。', '拜祖先'],
];
/** 从 today 起一年里的应景日子，近的在前。 */
export function seasons(today: string): Season[] {
  const [y, m, d] = today.split('-').map(Number);
  const ly = Solar.fromYmd(y, m, d).getLunar().getYear();
  const on = (at: Row[2], k: number) => {
    if (typeof at !== 'string') return lunarToSolar(ly + k, at[0], at[1]);
    return Solar.fromYmd(y + k, 6, 1).getLunar().getJieQiTable()[at === '冬至' ? 'DONG_ZHI' : at].toYmd() as string;
  };
  return ROWS.map(([key, name, at, what, hour = '出门、办事', usual]) => ({ key, name, what, hour, ...(usual ? { usual } : {}), date: [0, 1].map((k) => on(at, k)).find((x) => x >= today)! })).sort((a, b) => a.date.localeCompare(b.date));
}
/** 三天以内最近的一个。 */
export const soonSeason = (today: string): Season | undefined => seasons(today).find((s) => gap(s.date, today) <= 3);
/**
 * 这天的事几点好，一句，不带句号；过年安排、我们家的一年、提醒、首页倒数都用这一句。h：那天的好时辰「9–11、19–21 点」，取不到就不说。
 * 贴春联、拜年、上坟都是白天的事：傍晚 5 点以后的钟点不写（L04-C：叫人初一晚上 5 点出门拜年）。
 */
export function seasonHour(s: Season, h?: string): string {
  if (!s.hour || !h) return '';
  const day = h.replace(/ ?点$/, '').split('、').filter((x) => parseInt(x, 10) < 17);
  return day.length ? `${s.hour}挑 ${day.join('、')} 点` : s.usual ?? '';
}
export const seasonSay = (s: Season, today: string, h?: string) => { const at = seasonHour(s, h); return { lead: leftSay(s.name, gap(s.date, today), true), what: `老习俗：${s.what}${at && `${at}。`}` }; };
