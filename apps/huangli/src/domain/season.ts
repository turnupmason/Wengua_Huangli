/**
 * 应景的日子（D-0040 第二节第 4 条）：小年到腊八，提前 3 天给一句「这天照老规矩做什么、几点好」。
 * 节俗与今日页节俗栏（server/today-extra.ts JIESU）同一说法，都是民间老习俗，不判吉凶；日子由习俗定，不叫人另挑（D-0039）。
 * 几点用每天一句的「平常办事好时辰」（DigestDay.h），这里不另算。
 */
import { lunarOf, termDay } from './lunarLite';
import { leftSay } from './countdown';
import { gap, lunarToSolar, mdOf, plus } from './familyDays';

/** hour：几点好这一句的开头；空的＝这天的事本来就有定时候，what 里写了。 */
export interface Season { key: string; name: string; date: string; what: string; hour: string; /** 白天没有好钟点时照习俗说的 */ usual?: string; /** 家里有白事的头一年，换过说法了（inMourning） */ mourn?: true }
type Row = [key: string, name: string, at: [number, number] | string, what: string, hour?: string, usual?: string];
/** at：农历月日，或节气名。除夕记十二月三十，没有三十的取月底。 */
const ROWS: Row[] = [
  ['laba', '腊八', [12, 8], '喝腊八粥，豆子前一晚先泡上。'],
  ['weiya', '尾牙', [12, 16], '商家做牙，拜土地公、请员工吃饭。', '拜土地公'],
  ['xiaonian', '北方小年', [12, 23], '送灶君，广东叫「谢灶」。北方多在这天（廿三），南方多在第二天（廿四）。送灶在傍晚以后就好，不用另挑时辰。', ''],
  ['xiaonian2', '南方小年', [12, 24], '和前一天的北方小年一样，送灶君，广东叫「谢灶」。南方多在这天（廿四），傍晚以后就好；北方多在这天扫房子。', ''],
  ['nian28', '年廿八', [12, 28], '广东、港澳、新马一带这天大扫除，叫「洗邋遢」；北方多在廿四扫。', ''],
  ['chuxi', '除夕', [12, 30], '贴春联、拜祖先、吃团年饭、守岁。', '贴春联、拜祖先', '贴春联、拜祖先赶在团年饭以前就好'],
  ['chuyi', '大年初一', [1, 1], '拜年、派红包。', '拜年', '拜年多在上午'],
  ['chuer', '正月初二', [1, 2], '多在这天回娘家拜年，也有地方在初三、初四。', '拜年'],
  ['chusan', '正月初三', [1, 3], '俗称「赤狗日」，台湾、闽南习俗这天不出门拜年访客、不办喜事；广东叫「赤口」，也不去拜年。', ''],
  ['chuwu', '正月初五', [1, 5], '北方叫「破五」，吃饺子；南方多在这天迎财神、开市。', '迎财神、开门'],
  ['chuqi', '正月初七，人日', [1, 7], '旧说是人的生日，有吃七样菜做的「七宝羹」的习俗。', ''],
  ['kaigong', '正月初八', [1, 8], '年后开工、开市多在初四到初八，照习俗的日子办就好，不用另挑；新店头一次开张的才另挑日子。', '开门'],
  ['chujiu', '正月初九，拜天公', [1, 9], '玉皇诞，福建、台湾、南洋的福建人多在前一晚 11 点以后开始拜，就是{前一天}夜里。', ''],
  ['yuanxiao', '元宵', [1, 15], '赏花灯、猜灯谜、吃元宵（汤圆）。'],
  ['longtaitou', '二月二，龙抬头', [2, 2], '北方有理发、吃春饼的习俗。'], // 钟点是那天平常办事的，理发几点、宜不宜看理发页（盲审三 t22m-2、t17m-5）
  ['qingming', '清明', '清明', '扫墓祭祖、踏青。', '上坟'],
  ['duanwu', '端午', [5, 5], '吃粽子、挂艾草菖蒲、赛龙舟。'],
  ['qixi', '七夕', [7, 7], '牛郎织女相会的日子，旧俗女子拜七姐、乞巧。'],
  ['zhongyuan', '中元', [7, 15], '祭祖、给先人烧衣，有的地方七月十四就办。', '祭祖'],
  ['zhongqiu', '中秋', [8, 15], '赏月、吃月饼，一家团圆。'],
  ['chongyang', '重阳', [9, 9], '登高、敬老；岭南有这天前后拜山扫墓的习俗。', '登高、上山'],
  ['dongzhi', '冬至', '冬至', '拜祖先，一家人吃团圆饭：北方多吃饺子，南方多吃汤圆。《四民月令》里先祭水神，再祭祖宗，再给长辈敬酒。', '拜祖先'],
];
/** 家里有白事的头一年，过年这三天换说法；过年安排、提醒、首页、我们家的一年同一处（N26g-2）。 */
const MOURN: Record<string, string> = { chuxi: '拜祖先，一家人吃顿团年饭，照家里长辈说的办。', chuyi: '在家陪陪家里人，照家里长辈说的办。', chuer: '回不回娘家，照家里长辈说的办。', longtaitou: '北方有吃春饼的习俗。' /* 不劝理发 */ };
export const inMourning = (s: Season): Season => (MOURN[s.key] ? { ...s, what: MOURN[s.key], hour: s.key === 'chuxi' ? '拜祖先' : '', usual: undefined, mourn: true } : s);
const QUIET = new Set(['nian28', 'chuer', 'chusan', 'chuqi']);
/** 从 today 起一年里的应景日子，近的在前。all：连廿八、初二、初三、初七也要（过年安排、我们家的一年）。zao：家里廿三还是廿四送灶（RemindSet.zao，由调用的地方读了传进来），给了只留那一天，叫「小年，送灶」；没给两天都在（N15-5）。 */
export function seasons(today: string, all = false, zao?: '23' | '24'): Season[] {
  const y = Number(today.slice(0, 4)), ly = lunarOf(today).y;
  const on = (at: Row[2], k: number) => {
    if (typeof at !== 'string') return lunarToSolar(ly + k, at[0], at[1]);
    return termDay(y + k, at);
  };
  return ROWS.filter(([key]) => (all || !QUIET.has(key)) && !(zao && key === (zao === '24' ? 'xiaonian' : 'xiaonian2')))
    .map((x): Row => (zao && x[0].startsWith('xiaonian') ? ['xiaonian', '小年，送灶', x[2], ROWS.find(([k]) => k === 'xiaonian')![3].replace(zao === '23' ? /，广东叫「谢灶」|北方多在[^。]*。/g : /北方多在[^。]*。/, '').replace('送灶君', zao === '24' ? '送灶君、扫房子' : '送灶君').replace(/$/, zao === '23' ? '第二天（廿四）扫房子。' : '') /* 老话「廿四，扫房子」（盲审七 y24f-Z3） */, x[4]] : x))
    .map(([key, name, at, what, hour = '办事' /* 不带「出门」：出远门避开几点另有一句（32j-1） */, usual]) => ({ key, name, what, hour, ...(usual ? { usual } : {}), date: [0, 1].map((k) => on(at, k)).find((x) => x >= today)! })).map((s) => ({ ...s, what: s.what.replace('{前一天}', mdOf(plus(s.date, -1))) }) /* 拜天公：是哪天夜里 */).sort((a, b) => a.date.localeCompare(b.date));
}
/**
 * 这天的事几点好，一句，不带句号；过年安排、我们家的一年、提醒、首页倒数都用这一句。h：那天的好时辰「9–11、19–21 点」，取不到就不说。
 * 贴春联、拜年、上坟都是白天的事：傍晚 5 点以后的钟点不写（L04-C：叫人初一晚上 5 点出门拜年）。
 */
export function seasonHour(s: Season, h?: string): string {
  if (!s.hour || !h) return '';
  const day = h.replace(/ ?点$/, '').split('、').filter((x) => parseInt(x, 10) < 17);
  // 除夕、初一到处同一句打头，有钟点的接在后面（32h-4：首页说不用另挑，过年安排又给了钟点）
  return day.length ? `${s.usual ? `${s.usual}；想挑时辰的` : s.hour}挑 ${day.join('、')} 点` : s.usual ? `${s.usual}，不用另挑时辰` : '';
}
/** 除夕前 35 天说的那句：App 的通知和加到日历的过年安排同一处（N34：网页的头一声要等到腊八前一晚）。away：人在国外的，说寄回家的、约人、请假。 */
export const EVE_FAR = 35;
export const eveFar = (away: boolean) => (away ? '寄回家的东西，现在寄还赶得上；年夜饭约谁、在哪吃，先说好；要回国的看看机票，那几天先请假。' : '要寄的东西、年夜饭、机票，现在定还不挤；火车票看好哪天开卖。');
export const seasonSay = (s: Season, today: string, h?: string) => { const at = seasonHour(s, h); return { lead: leftSay(s.name, gap(s.date, today), true), what: `老习俗：${s.what}${at && `${at}。`}` }; };
