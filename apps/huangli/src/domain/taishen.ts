/**
 * 月胎神（第五轮 B-12）：家有孕妇时，这个月胎神在床、在灶，安床、安灶提醒一句；只作提醒，不影响宜忌、等级。
 * 数据同今日页「胎神占方」（server/today-extra.ts，《剋择讲义注解》十二个月胎神占方，按农历月、不问节气，闰月按本月）。
 * 按服务器给的农历标签（如「冬月初九」「闰六月初三」）取月，不在首屏加载历法库。
 */
import { day as DAY, month as MONTH } from '../../server/data/B050-taishen.json';
import { dayGz } from './ganzhi';
import { taishenSay } from './voice';

/** 胎神所占之处的白话（第三轮 H-06，n2：「厨灶栖」没写白话）：先认两字词，再认单字。今日资料（server/today-extra.ts）、提醒、小组件同一份。 */
const TS_WORD: [string, string][] = [
  ['仓库', '仓库'], ['房床', '卧房的床'], ['碓磨', '石碓石磨'], ['鸡栖', '鸡窝'], ['大门', '大门'], ['身床', '孕妇睡的床'],
  ['门', '门口'], ['床', '床'], ['厨', '厨房'], ['灶', '灶台'], ['炉', '炉子'], ['厕', '厕所'], ['碓', '石碓（舂米的石臼）'], ['磨', '石磨'],
  ['户', '门户'], ['窗', '窗'], ['堂', '厅堂'], ['房', '卧房'], ['仓', '仓房'], ['栖', '鸡窝'],
];
export function taishenPlace(zhan: string): string {
  const out: string[] = [];
  for (let s = zhan.replace(/^占/, ''); s; ) {
    const w = TS_WORD.find(([k]) => s.startsWith(k));
    if (!w) { out.push(s[0]); s = s.slice(1); continue; }
    if (!out.includes(w[1])) out.push(w[1]);
    s = s.slice(w[0].length);
  }
  return out.join('、');
}
/** 「外东南」→「屋外东南方」，「房内北」→「屋里北边」。 */
export const taishenFang = (fang: string) => fang.replace(/^外(.+)$/, '屋外$1方').replace(/^房内(.+)$/, '屋里$1边');
/** 某天胎神在哪一句，不带句号：「胎神在卧房的床：那儿别打孔、搬重物，别处照常」；和今日页首屏同一句（plain.ts taishenSay）。手机里就能算，排提醒、小组件用。 */
export function taishenTop(date: string): string {
  const t = (DAY as Record<string, { zhan: string; fang: string }>)[dayGz(date)];
  return taishenSay(`这天在${taishenPlace(t.zhan)}一带、${taishenFang(t.fang)}；农历这个月在屋里。`, '')?.top ?? '';
}

/** 农历标签所在月的月胎神，如「房床」「炉灶」；认不出为空。 */
export function monthTaishen(lunarLabel: string): string {
  const m = /^闰?(.+?)月/.exec(lunarLabel)?.[1];
  const key = m === '冬' ? '十一' : m === '腊' ? '十二' : m;
  return (key && (MONTH as Record<string, string>)[key]) || '';
}

/** 安床、安灶碰上这个月胎神在床、在灶时的一句提醒；别的事、别的月份为空。what 可用事名或事项编号。第八轮 T4.7（w8-T2）：不带「（只作提醒）」尾巴（竖排存图不过 sayLite）。 */
export function taishenMonthWarn(lunarLabel: string, what: string): string {
  const t = monthTaishen(lunarLabel);
  if ((what === '安床' || what === 'anchuang') && t.includes('床')) return `家有孕妇：这个月胎神在${t === '身床' ? '孕妇睡的床' : '卧房的床'}，旧说不宜随便移床、安床；有身孕的先不移旧床，一定要移就避开胎神占床的日子`;
  if ((what === '安灶' || what === 'anzao') && t.includes('灶')) return `家有孕妇：这个月胎神在${t === '炉灶' ? '炉子、灶台' : '厨房灶台'}，旧说不宜动灶、安灶`;
  return '';
}

/** 这天的日胎神占不占床（安床）、灶（安灶）：如癸巳日「占房床」（《剋择讲义》六十甲子日胎神占方）。 */
export function taishenDayHit(ganzhi: string, what: string): boolean {
  const z = (DAY as Record<string, { zhan: string }>)[ganzhi]?.zhan ?? '';
  return what === 'anchuang' || what === '安床' ? z.includes('床') : what === 'anzao' || what === '安灶' ? /灶|炉/.test(z) : false;
}
/**
 * 家有孕妇时安床、安灶（搬家按安床）碰上胎神的一句（第七轮 C12，x5）：选日子的最吉卡、免费预告、分享和日课单同一句；
 * 这个月胎神在床（D-0023 第 10 点，同级排后）照日课单说「可提前或延后」，这天日胎神正占床的另点名。只作提醒，等级不变。
 */
export function taishenHeed(lunarLabel: string, ganzhi: string, what: string): string {
  const w = what === 'banjia' ? 'anchuang' : what;
  if (w !== 'anchuang' && w !== 'anzao') return '';
  const m = !!taishenMonthWarn(lunarLabel, w);
  const d = taishenDayHit(ganzhi, w);
  if (!m && !d) return '';
  const at = w === 'anzao' ? '灶' : '床';
  // 腊月、正月都在床：写「这个月」、叫人等过这个月，等到正月又是同一句（盲审二 s12m-4），写明是农历哪几个月
  const MS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'], k = MS.indexOf(/^闰?(.+?)月/.exec(lunarLabel)?.[1] ?? ''), ms: string[] = [];
  for (let i = k; k >= 0 && ms.length < 12 && taishenMonthWarn(`${MS[i % 12]}月`, w); i++) ms.push(`${MS[i % 12]}月`);
  const yue = `农历${ms.join('、')}`;
  const head = m && d ? `${yue}胎神在${at}，这天胎神也正在${at}` : m ? `${yue}胎神在${at}、这天不在` /* 第十轮复测 z7-N1 */ : `这天胎神正在${at}`;
  if (what === 'banjia') return `${m && !d ? `${yue}胎神在床` : head}：搬家时床请别人搬，摆好就别再挪；讲究的另挑一天安床`; // 「床先不动」读不出晚上睡哪（盲审七 y56f-15）
  // fix16 B3-12（y3）：这天就是本月最好的一天时，「另挑一天」和「最吉」自相矛盾——说清只是老说法提醒、等级不变，介意的再另挑
  // 1.28.0（D-0024 第 13 点）：安灶胎神在灶的月份同安床排后，同一句
  return m ? `${head}，${w === 'anzao' ? '安灶' : '安床'}能等的过了农历${ms[ms.length - 1]}再办，等不了的${d ? '另挑一天' : '这天可以办'}` : `${head}，老讲究先别动${at}，${w === 'anzao' ? '安灶' : '安床'}另挑一天`;
}
/** 候选卡、核对单那一句（第七轮 C12：月胎神之外，这天日胎神正占床、灶的也写）。 */
export function taishenWarn(lunarLabel: string, ganzhi: string, what: string): string {
  const m = taishenMonthWarn(lunarLabel, what);
  if (!taishenDayHit(ganzhi, what)) return m;
  const at = what === 'anzao' || what === '安灶' ? '灶' : '床';
  return m ? m.replace(/，旧说/, `，这天胎神也正在${at}，旧说`) : `家有孕妇：这天胎神正在${at}，旧说不宜${at === '灶' ? '动灶、安灶' : '随便移床、安床'}`;
}

/** 预产期前后一个月的搬家、安床、安灶、装修（第五轮起日课单用；fix16 D-21b 选日子同一句）：只作提醒。 */
export function dueNear(c: { due?: string; type?: string }, itemId: string, date: string): string {
  // fix16 D-21b：选日子搬家、安床、安灶、装修也用这一句（x13：装修也要提醒）
  if (!c.due || !['banjia', 'anchuang', 'anzao', 'zhuangxiu'].includes(itemId)) return '';
  const gap = Math.round((Date.parse(date) - Date.parse(c.due)) / 86_400_000);
  return Math.abs(gap) <= 30 ? `这天在预产期（${Number(c.due.slice(5, 7))}月${Number(c.due.slice(8, 10))}日）${gap < 0 ? '前' : gap > 0 ? '后' : '当天'}${gap ? ` ${Math.abs(gap)} 天` : ''}，请家人按实际情况商量${itemId === 'zhuangxiu' ? '如何减少装修的噪声、气味' : itemId === 'anzao' ? '安灶安排' : itemId === 'anchuang' ? '安床安排' : /^kai/.test(c.type ?? '') ? '谁去店里拜神入伙' /* 第九轮 X7（x1-B5）：开店日课的拜神入伙不是搬家 */ : '搬家安排'}（只作提醒）` : '';
}

/**
 * 家有孕妇时安床、安灶的同级先后（越大越前）：2 没碰上胎神；1 这天日胎神正在床、灶（D-0037 Q2 起跨档排后，taishenPrefer.jump）；
 * 0 这个月胎神在床、在灶（同级排后、有别的上吉次吉时不当最吉：D-0023 第 10 点安床，1.28.0 D-0024 第 13 点安灶）；
 * -1 这个月胎神在床、这天日胎神也正在床（第八轮 R4-3：在胎神月里也再排后）。0 和 -1 都不当最吉（notTop 认「≤ 0」）。
 * 选日子（PickView）、出日课（ProView）、免费预告（server/almanac.ts teaserOf）同一份。
 */
export const taishenRank = (lunarLabel: string, ganzhi: string, what: 'anchuang' | 'anzao') => {
  const day = taishenDayHit(ganzhi, what); // D-0037 Q2：日胎神正在灶的安灶也算（第九轮 y3-B1）
  return taishenMonthWarn(lunarLabel, what) ? (day ? -1 : 0) : day ? 1 : 2;
};
/**
 * 家有孕妇才说的安床日游神一句（第八轮 R4-1，D-0028 Q63）：服务器不再人人都给（1.40.0），勾了「家有孕妇」的页面补上；只提醒，不算进旧讲究叠加。
 * 日游神在屋里：癸巳到戊申十六天（六十甲子第 30–45）。
 */
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
export function youshenPreg(ganzhi: string, what: string): string {
  const k = JZ.indexOf(ganzhi);
  return (what === 'anchuang' || what === '安床') && k >= 29 && k <= 44 ? '家有孕妇的留意：这天日游神在屋里，有的书说孕妇的房里不宜安床（只提醒）' : '';
}
/** 这一天还算不算「家有孕妇」（第八轮 R4-2）：过了预产期（宝宝按期已出生）就不再按孕妇提醒、排序。due 不知道的照勾选算。 */
export const pregnantOn = (pregnant: boolean, date: string, due?: string) => pregnant && (!due || date <= due);
/** rank.ts rankMonth 的 Prefer：notTop 只让开 ≤ 0（月胎神）那几天。due：预产期，过了的日子不按孕妇排（第八轮 R4-2）。 */
export const taishenPrefer = (what: 'anchuang' | 'anzao', due?: string) => ({
  of: (d: { lunarLabel: string; ganzhi: string; date?: string }) => (d.date && !pregnantOn(true, d.date, due) ? 2 : taishenRank(d.lunarLabel, d.ganzhi, what)),
  loss: (d: { lunarLabel: string; ganzhi: string }) => ((at) => (taishenRank(d.lunarLabel, d.ganzhi, what) === 1 ? `这天胎神正在${at}（家有孕妇，安${at}排后）` : taishenRank(d.lunarLabel, d.ganzhi, what) === -1 ? `这个月胎神在${at}，这天胎神也正在${at}（家有孕妇，安${at}排后）` : `这个月胎神在${at}（家有孕妇，安${at}排后）`))(what === 'anzao' ? '灶' : '床'),
  notTop: true,
  // D-0037 Q2 B：这天胎神正在床、灶的跨档排后（2，有低一档的日子时不当第一张）；只是胎神月的照 D-0023 第 10 点不当最好、不拿「平」顶（1）。等级不变
  jump: (d: { lunarLabel: string; ganzhi: string; date?: string }) => (d.date && !pregnantOn(true, d.date, due) ? 0 : ({ 2: 0, 1: 2, 0: 1, [-1]: 2 } as Record<number, number>)[taishenRank(d.lunarLabel, d.ganzhi, what)]),
  // 第九轮 X7（v7-B1、z7-B1）：日胎神在床、月胎神在床各算一条同级排后，和冲夫妻、俗忌一起数（D-0024 第 7 条、F08 B 都是同级排后，谁也不压过谁）
  pen: (d: { lunarLabel: string; ganzhi: string; date?: string }) => (d.date && !pregnantOn(true, d.date, due) ? 0 : ({ 2: 0, 1: 1, 0: 1, [-1]: 2 } as Record<number, number>)[taishenRank(d.lunarLabel, d.ganzhi, what)]),
});
/** 这天胎神正在哪儿，动那儿的事就不举（D-0042 第八节，L05-A：头一句说胎神在厨房，宜里又写「修厨房」）。 */
const TS_EVENT: [RegExp, RegExp][] = [[/厨|灶|炉/, /厨|灶/], [/床/, /床/], [/门|户/, /门(?!诊)/], [/仓|库/, /仓库/], [/厕/, /厕/], [/栖/, /鸡/], [/碓|磨/, /碓|磨/]];
export const taishenOff = (ganzhi: string, yi: string[]) => { const z = (DAY as Record<string, { zhan: string }>)[ganzhi]?.zhan ?? ''; return yi.filter((x) => TS_EVENT.some(([at, what]) => at.test(z) && what.test(x))); };
/** 家有孕妇、胎神或日游神在床在灶的日子：安床、安灶不拿来当「宜」的例子（第十轮复测 p14-1；宜栏照列，旁边说明）。 */
export const pregOff = (f: { lunarLabel: string; ganzhi: string }) => ['安床', '安灶'].filter((x) => taishenWarn(f.lunarLabel, f.ganzhi, x) || youshenPreg(f.ganzhi, x));
