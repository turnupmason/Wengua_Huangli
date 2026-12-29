/**
 * 典籍里问老词的两种常见问法：冲合刑害（「子午相冲」「甲己合」「寅卯辰三会」），和「破日能不能拆房」。
 * 冲合照干支表推；十二建照 JIANCHU_SAY、事项那张表说，不另写一份好坏。
 */
import { CHONG, GAN, JIAZI, SHU_HAI, SHU_PO, SHU_XING, zi } from './ganzhi';
import { JIANCHU_SAY } from './plain';

const S = (z: string) => A(z).slice(0, -1), A = (z: string) => `属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[zi(z)]}的`, G = '[甲乙丙丁戊己庚辛壬癸]', Z = '[子丑寅卯辰巳午未申酉戌亥]', DAILY = '平常过日子不用管';
const SAN: [string, string][] = [['申子辰', '水'], ['亥卯未', '木'], ['寅午戌', '火'], ['巳酉丑', '金']], HUI: [string, string][] = [['寅卯辰', '木'], ['巳午未', '火'], ['申酉戌', '金'], ['亥子丑', '水']];
const REL: Record<string, string> = { 冲: '相冲', 合: '六合', 害: '相害', 穿: '相害', 刑: '相刑', 破: '相破', 克: '' };
const same = (a: string, b: string) => [...a].sort().join('') === [...b].sort().join('');

/** 两个地支是什么关系，一对可以有两样（寅亥又合又破） */
function zhiRel(a: string, b: string): string[] {
  return [CHONG(a) === b && '相冲', (zi(a) + zi(b)) % 12 === 1 && '六合', SHU_HAI[a] === b && '相害', (SHU_XING[a] ?? '').includes(b) && '相刑', SHU_PO[a] === b && '相破', a !== b && (zi(a) - zi(b) + 12) % 4 === 0 && '三合里的一对'].filter((x): x is string => !!x);
}
const MEAN: Record<string, string> = {
  相冲: `正好相对。日子冲到自己的属相，大事另挑一天，${DAILY}`, 六合: '是合得来的一对，日子和自己的属相相合，办事顺一些', 相害: `，老说法合不大来，比相冲轻得多，${DAILY}`, 相刑: `凑在一起，老说法容易别扭，比相冲轻得多，${DAILY}`, 相破: `犯一点小别扭，是最轻的一种，${DAILY}`, 三合里的一对: '也叫半合，合得来',
};

/** 「甲子年下一次是哪年」「丙午年是哪一年」 */
export function gzYear(s: string, now: Date): { say: string; cover: string } | null {
  const m = new RegExp(`(${G})(${Z})年(?:下一?[次回个]|上一?[次回个]|是|都?有|在)*(?:哪一?年|哪几年|什么时候|几几年|多少年)`).exec(s), i = m ? JIAZI.indexOf(m[1] + m[2]) : -1;
  if (i < 0) return null;
  const y = now.getFullYear(), next = y + ((i - (y - 4) % 60 + 60) % 60);
  return { say: `${m![1]}${m![2]}年六十年一回：${next === y ? `今年 ${y} 年就是` : `上一回是 ${next - 60} 年，下一回是 ${next} 年`}，属${A(m![2])[1]}。从那年立春起算；平常说的过年换属相，从大年初一算。`, cover: m![0] };
}

/** 返回那句话和认出来的那几个字 */
export function heChong(s: string): { say: string; cover: string } | null {
  // 四个字连着说的：寅申巳亥、子午卯酉、辰戌丑未
  const four = /[寅申巳亥]{4}|[子午卯酉]{4}|[辰戌丑未]{4}/.exec(s)?.[0];
  if (four && new Set(four).size === 4) {
    const [w, pairs] = four.includes('寅') ? ['四孟', '寅申、巳亥'] : four.includes('子') ? ['四仲', '子午、卯酉'] : ['四季', '辰戌、丑未'], xing = w === '四孟' ? '寅、巳、申三个又叫三刑，亥是自刑' : w === '四仲' ? '子、卯又相刑，午、酉是自刑' : '丑、戌、未三个又叫三刑，辰是自刑';
    return { say: `${four}是十二地支里的一组四个，老书叫「${w}」：里头${pairs}两两相冲，${xing}。属相是${S(four[0])}、${S(four[1])}、${S(four[2])}、${S(four[3])}的，日子冲到自己才换一天办大事，${DAILY}。`, cover: /[寅申巳亥子午卯酉辰戌丑未]{4}(?:.?三?刑|四?冲)?/.exec(s)![0] };
  }
  let m = new RegExp(`(${Z})[、和跟与]?(${Z})[、和跟与]?(${Z})(?:(?:是|的)?(?:三[合会刑]|[合会刑]))?[木火金水土]?局?`).exec(s);
  if (m) {
    const t = m[1] + m[2] + m[3], san = SAN.find(([x]) => same(x, t)), hui = HUI.find(([x]) => same(x, t)), who = `${[...t].map(S).join('、')}的`;
    if (san) return { say: `${t}是三合里的一组，合起来属${san[1]}：${who}合得来。日子和自己的属相相合，办事顺一些。`, cover: m[0] };
    if (hui) return { say: `${t}叫三会，三个挨着的地支凑在一起，属${hui[1]}，也就是一个季节的三个月。看八字的人才用，挑日子不看它。`, cover: m[0] };
    if (same(t, '寅巳申') || same(t, '丑戌未')) return { say: `${t}是三刑里的一组：${who}凑在一起，老说法容易别扭，比相冲轻得多，${DAILY}。`, cover: m[0] };
  }
  m = new RegExp(`(${Z})[、和跟与]?(${Z})(?:日|时|年)?(?:是|算)?(?:不是)?(?:相|六|半)?(?:互|自)?([冲合害穿刑破])(?:还是|或者?|又)?相?([冲合害穿刑破]?)`).exec(s);
  if (m) {
    const [, a, b, r] = m, rel = a === b ? (/[辰午酉亥]/.test(a) ? ['自刑'] : []) : zhiRel(a, b), want = REL[r];
    const hit = rel.find((x) => x === want || (r === '合' && x.startsWith('三合'))), who = `${A(a)}和${A(b)}`;
    if (rel[0] === '自刑') return { say: `${a}${a}叫自刑：两个一样的碰在一起，老说法是自己跟自己过不去，很轻，${DAILY}。`, cover: m[0] };
    if (hit) return { say: `${a}和${b}${/^相/.test(hit) ? '' : '是'}${hit}${rel.filter((x) => x !== hit).map((x) => `，也算${x}`).join('')}：${who}${MEAN[hit]}。`, cover: m[0] };
    return { say: `${a}和${b}不是${want}${rel[0] ? `，是${rel.join('，也算')}：${who}${MEAN[rel[0]]}` : `，没有特别的说法，${who}照常相处`}。`, cover: m[0] };
  }
  m = new RegExp(`(${G})[、和跟与]?(${G})(?:是|算)?(?:五|相)?([合冲])(?:化?[木火土金水])?`).exec(s);
  if (m) {
    const [i, j] = [GAN.indexOf(m[1]), GAN.indexOf(m[2])], he = Math.abs(i - j) === 5, chong = Math.abs(i - j) === 6 && Math.min(i, j) < 4;
    const w = m[1] + m[2];
    if (he) return { say: `${w}合是天干五合里的一对，合起来属${'土金水木火'[Math.min(i, j)]}。五对是甲己、乙庚、丙辛、丁壬、戊癸，书里当作和气的一样，挑日子只作参考。`, cover: m[0] };
    return { say: chong ? `${m[1]}和${m[2]}是天干相冲里的一对，一共四对：甲庚、乙辛、丙壬、丁癸。比属相相冲轻，${DAILY}。` : `${m[1]}和${m[2]}没有合、冲的说法。天干相合的是甲己、乙庚、丙辛、丁壬、戊癸，相冲的是甲庚、乙辛、丙壬、丁癸。`, cover: m[0] };
  }
  return null;
}

/** 问的那件事｜十二建那句话里怎么叫它 */
const DO: [RegExp, string][] = [
  [/拆(?:旧|老)?(?:房子?|屋子?|墙|迁)?/, '拆旧房'], [/看病|看牙|拔牙|看医生|做?手术|打针|吃药|体检/, '看病'], [/结婚|嫁娶|婚礼|领证|办喜事|订婚/, '结婚'], [/搬家|入宅|搬新家|入伙/, '搬家'], [/开业|开张|开店|开市/, '开业'], [/签约|签?合同|交易/, '签约'],
  [/理发|剪头发?|剃头/, '理发'], [/洗澡|洗头/, '洗澡'], [/打扫|大扫除/, '打扫'], [/出远门|远行|出行|旅[游行]|出差/, '出行'], [/上任|入职/, '上任'], [/入学|开学|上学/, '入学'], [/请客|聚餐/, '请客'], [/安床/, '安床'], [/安葬|下葬|出殡/, '丧葬'],
  [/动土|动工|装修|盖房|修造/, '动土'], [/裁衣|做衣服/, '裁衣'], [/收钱|收款|要账/, '收钱'], [/修墙|补墙/, '墙'], [/乘船|坐船/, '乘船'],
];
export const CAN = /能|可以|可不可以|适合|合适|宜不宜|宜|好不好|行不行|行吗|好吗/;
/** 平常的事：哪天都照常 */
export const PLAIN = /出门(?!远)|上班|上学|买菜|逛街|吃饭|聚会|约会/;
/** 「破日可以拆房子吗」：先答能不能，再说这天是怎么回事。bad：事项那张表说要避开的日子，good：说合适的 */
export function jianCan(s: string, table: (s: string) => [good: string, bad: string] | null): { say: string; cover: RegExp } | null {
  const m = /([建除满平定执破危成收开闭])日/.exec(s), rest = m ? s.replace(m[0], '') : '';
  if (!m || !CAN.test(rest)) return null;
  const d = m[0], say = JIANCHU_SAY[m[1]], act = DO.find(([re]) => re.test(rest)), tail = `「${d}」${say}。`;
  if (!act) return PLAIN.test(rest) ? { say: `能，平常过日子照常，不用看这个。${tail}`, cover: PLAIN } : null;
  const no = /([^，。；]*?)(?:这些|这些大事)?避开|不办([^，。；]*)/.exec(say.replace(/[^；]*通书说/, '')), yi = /宜([^，。；]+)/.exec(say)?.[1] ?? '', t = table(s);
  const good = yi.includes(act[1]) || !!t?.[0].includes(d), bad = !!(no && (no[1] ?? no[2]).includes(act[1])) || !!t?.[1].includes(d);
  const w = act[0].exec(rest)![0];
  return { say: `${good ? '能，老书说合适。' : bad ? `不合适，${w}换一天好。` : `老书讲${d}时没有单提${w}，要看那天合起来的结论。`}${tail}`, cover: act[0] };
}
