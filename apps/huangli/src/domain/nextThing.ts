/**
 * 办完一件，接下一件（D-0040 第二节第 3 条）：定下一天以后，后面跟着哪几件、隔多久、要先备什么。
 * 能算的直接给公历哪天，要另外挑的给「去挑」。只列日子，不判吉凶。带历法库（做七、农历），按需加载。
 * 出处：满月、百日、周岁同「我家」kidMarks；满月即剃见《选择》（docs/dianji/B085-表.md 3065）；胎神见《剋择讲义》（TaishenDays）；抓周见 docs/knowledge/qiming/B094/03-p081-p115.md（江浙风俗）；
 * 做七、百日、周年同做七排期（zuoqi.ts）；初五、初八同今日页节俗。其余是民间通行的，写「老习俗」；没有出处又拿不准的（圆坟哪天、几年立碑）不写日子。
 */
import { kidMarks } from '../services/jia';
import type { Chain } from './after';
import type { EventId } from './almanacShared';
import { lunarMd, occurrences, plus, yearsOn } from './familyDays';
import { nextLunar } from './lunarNext';
import { zuoqi } from './zuoqi';

/** when：隔多久；date：算得出的公历哪天；hash：去哪一页（没有 date 的是去挑）；e：要另挑的那件事；src：依据。 */
export interface Step { name: string; when: string; date?: string; hash?: string; e?: EventId; note?: string; src?: string }
const LAO = '老习俗';
/** today 之前的月份挑不了，从今天那个月起。 */
const go = (e: EventId, date: string, today: string) => ({ e, hash: `#/pick?e=${e}&m=${(date > today ? date : today).slice(0, 7)}` });
/** date：定的那天；宝宝是生日或预产期。wedding：领证的人已定的婚礼；death：过世那天。 */
export function stepsOf(chain: Chain, date: string, today: string, o: { wedding?: string; death?: string } = {}): Step[] {
  const year = (what: string): Step => ({ name: `${what}一周年`, when: '满一年', date: yearsOn(date, 1) });
  const huimen = (w?: string): Step => ({ name: '回门', when: '婚礼第三天', ...(w ? { date: plus(w, 2) } : {}), src: LAO, note: '婚礼当天算第一天；也有当天就回的，问问家里长辈。' });
  const bed = (w: string): Step => ({ name: '安床', when: '婚礼前几天', ...go('anchuang', w, today), src: LAO, note: '新床在婚礼前铺好。' });
  if (chain === 'cert') return [
    { name: '婚礼', when: o.wedding ? '已定' : '另挑日子', ...(o.wedding ? { date: o.wedding } : {}), ...go('jiaqu', date, today), note: '办酒席的日子和领证分开挑。' },
    bed(o.wedding ?? date), huimen(o.wedding), year('领证')];
  if (chain === 'wed') return [bed(date), huimen(date), year('结婚')];
  if (chain === 'baby') {
    const due = date > today;
    const [man, bai, zhou] = kidMarks(date).map(([, d]) => d);
    const est = due ? '按预产期估的，生了以后改成真实生日。' : '';
    return [
      ...(due ? [{ name: '每天的胎神', when: '怀着的时候', hash: '#/today', src: '《剋择讲义》', note: '今日页看这天家里哪儿先别动。' }, { name: '起名', when: '出生前后', hash: '#/tuisuan/qiming', note: '办出生证要写名字，先想几个。' }] : []),
      { name: '满月', when: '第 30 天', date: man, src: LAO, note: `出生当天算第一天。${est}` },
      { name: '剃胎头', when: '满月前后', ...go('titai', man, today), src: '《选择》', note: '书上说满月即剃。' },
      { name: '满月酒', when: '满月以后', ...go('manyue', man, today), src: LAO },
      { name: '百日', when: '第 100 天', date: bai, src: LAO },
      { name: '周岁', when: '满一年', date: zhou, src: LAO, note: '抓周：摆上书、笔、算盘，看孩子先抓哪样。' }];
  }
  if (chain === 'move') return [
    { name: '安床', when: '搬进去当天或之后', ...go('anchuang', date, today), src: LAO },
    { name: '请客暖房', when: '搬进去以后', ...go('yanke', plus(date, 1), today), src: LAO, note: '请亲友来新家坐坐、吃顿饭。' }, year('搬家')];
  if (chain === 'open') return [
    { name: '初五迎财神、开市', when: '过完年', date: nextLunar(1, 5, plus(date, 1)).date, src: LAO },
    { name: '初八开工', when: '过完年', date: nextLunar(1, 8, plus(date, 1)).date, src: LAO, note: '年后开市多在初四到初八，各地不一，照习俗的日子办就好。' }, year('开业')];
  if (chain === 'car') return [
    { name: '头一次出远门', when: '提车以后', ...go('chuxing', date, today) },
    { name: '车险续保', when: '约一年', date: yearsOn(date, 1), note: '多是一年一续，以保单上的日子为准。' }];
  if (chain === 'deal') return [
    { name: '搬家', when: '买房、租房的', ...go('banjia', date, today) },
    { name: '头一次出远门', when: '买车的', ...go('chuxing', date, today) }];
  if (chain === 'house') return [
    { name: '装修开工', when: '收房以后', ...go('zhuangxiu', date, today) },
    { name: '搬家', when: '装修好以后', ...go('banjia', date, today) }];
  const stone: Step = { name: '立碑', when: '各地时候不同', ...go('libei', date, today), note: '先问问家里长辈，再挑日子。' };
  if (!o.death) return [stone];
  const l = zuoqi(o.death);
  const last = l[l.length - 1].date;
  const ji = occurrences({ id: '', kind: 'ji', name: '', ...lunarMd(o.death), from: o.death }, last < today ? today : plus(last, 1))[0];
  return [...l.map((x) => ({ name: x.label, when: /周年/.test(x.label) ? '按农历算' : `第 ${x.day} 天`, date: x.date, src: LAO, ...(x.note ? { note: `${x.note}。` } : {}) })), stone, { name: '以后每年的忌日', when: '按农历算', date: ji.date, src: LAO, note: `农历${ji.lunar}${ji.note ? `，${ji.note}` : ''}。` }];
}
/** 往后还用得着的：过了的日子不列。 */
export const stepsAhead = (xs: Step[], today: string) => xs.filter((x) => !x.date || x.date >= today || x.when === '已定');

/** 定好的日子前 7 天（week）、前一晚（eve）要准备的事：都是实用的，老习俗写明，不写忌讳。改字会让已打的勾失效，只在必要时改。 */
export interface Prep { week: string[]; eve: string[] }
const PREP: [RegExp, Prep][] = [
  [/搬家|入宅|入伙/, { week: ['约好搬家公司，问清几点到、要不要预约电梯', '水、电、燃气过户，网络移机', '老习俗：米和水先送到新家'], eve: ['证件、钥匙、贵重东西单独一包，自己带', '第二天要用的装一箱：洗漱、充电器、换洗衣服'] }],
  [/领证/, { week: ['问清要带什么、要不要预约、那天上不上班', '看一眼证件有没有过期，拍好合照'], eve: ['证件、照片装进一个袋子', '说好几点在哪儿碰头'] }],
  [/婚礼|结婚|嫁娶/, { week: ['和酒店、司仪、摄影再对一遍时间和人数', '红包、喜糖分好装好'], eve: ['戒指、红包、敬茶的东西交给一个人管', '把化妆、接亲的钟点发给所有人', '手机充满电，早点睡'] }],
  [/^开业|开张/, { week: ['执照、许可证挂好，收款码试一遍', '给亲友、老客人发消息，说好几点开门'], eve: ['招牌灯、音响试一次，零钱备好', '花篮、红绸先摆到位'] }],
  [/满月酒|百日宴/, { week: ['定好桌数，告诉亲友几点到', '老习俗：备好红鸡蛋和回礼'], eve: ['宝宝的奶、尿布、换洗衣服装一包', '和家里说好：人多时少让人轮着抱'] }],
  [/出远门|出行|回家|返程|出差/, { week: ['证件看一眼有效期，票和住处对一遍', '常用的药先备好'], eve: ['查天气和路况', '关水、关燃气，证件和充电器装好'] }],
  [/安葬|出殡|附葬/, { week: ['和墓园、殡仪馆对好时间和要带的证件', '把时间、地点、怎么去告诉亲友'], eve: ['照片、花、祭品放在一起', '安排好车，和照顾老人孩子的人', '带上水和厚一点的衣服'] }],
];
export const prepOf = (name: string): Prep | undefined => PREP.find(([re]) => re.test(name))?.[1];
