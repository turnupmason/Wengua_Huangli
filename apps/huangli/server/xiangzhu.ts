/**
 * 相主扶山（规则集 1.15.0；决策 docs/decisions/0011-xiangzhu-fushan.md；ZHENGLI 第十三节，创始人 2026-12-07「按建议执行」）。
 * 第一层·古籍口径：事主只看生年干支（《协纪》卷三十三论相主「向来只论生年」），住宅只看坐山（二十四山）。
 * 证据与出处逐条见 docs/rules/candidates/XIANGZHU-FUSHAN.md；规则记录 R-YXJ-1F0-001。
 *
 * 三类用事（Y2）：山重（营造工序，以坐山为体）、命重（人事，以本命为主；入宅、安床、作灶兼看坐山大凶）、通用、葬事（只忌祭主天克地冲）。
 * 输出三种项：veto（否决，综合等级封顶「凶」）、minor（降一等）、good（吉项，可升一等），另有 notes（只提醒）。
 */
import { LunarUtil, Solar } from 'lunar-javascript';
import KAISHAN from './data/B007-kaishan.json';
import { daoShan, GONG_WX } from '../src/domain/diaogong';
import { GUI, LU, feiGong, zhenLu, zhenLuMaGui } from '../src/domain/benmingFei';
import { nianZibai, nvNotes, xingOf, type DayFacts } from './yuxiaji';
import { yueZibai } from './today-extra';
import { saodiOf, shoumuMing, xianming, zuoxiangNotes } from './b050';
import type { EventId, Zhu } from '../src/domain/almanacShared';

export type { Zhu };
export interface XiangzhuResult {
  cls: XzClass;
  veto: string[];
  minor: string[];
  good: string[];
  notes: string[];
  /** 相主是否查了、扶山是否查了。 */
  ming: boolean;
  fushan: boolean;
  mingGood: boolean;
  shanGood: boolean;
  /** 排序分（D-0012 W5）：吉项分轻重，减降等、否决。 */
  score: number;
  /** 1.33.0（D-0030）：《铅弹子》同级排前（正）排后（负）的合计，已算进 score。 */
  rank?: number;
}
export type XzClass = '山重' | '命重' | '通用' | '葬事';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const WX_GAN: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const chong = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
const LIUHE: Record<string, string> = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
const SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
const sanhe = (a: string, b: string) => a !== b && SANHE.some((g) => g.includes(a) && g.includes(b));
const ganKe = (a: string, b: string) => KE[WX_GAN[a]] === WX_GAN[b] || KE[WX_GAN[b]] === WX_GAN[a];
// 禄、天乙贵人、真禄马贵人与飞宫在 src/domain/benmingFei.ts（2026-12-15 移出给「本命与流年」工具共用，行为不变）
/** 羊刃：阳干临官前一位；阴干取《协纪》通行「乙辰丁未己未辛戌癸丑」。阴干另两说（寅巳巳申亥、阴干无刃）创始人 D-0028 Q66 定维持，详情写三说。 */
const REN: Record<string, string> = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
/** 天罡四煞（《协纪》卷三十三论相主）：寅午戌命忌丑，申子辰命忌未，巳酉丑命忌辰，亥卯未命忌戌。 */
const SISHA: Record<string, string> = { 寅: '丑', 午: '丑', 戌: '丑', 申: '未', 子: '未', 辰: '未', 巳: '辰', 酉: '辰', 丑: '辰', 亥: '戌', 卯: '戌', 未: '戌' };
export const xunKongOf = (gz: string) => xunKong(gz);
const xunKong = (gz: string) => {
  const i = (ZHI.indexOf(gz[1]) - GAN.indexOf(gz[0]) + 12) % 12; // 旬首地支
  return ZHI[(i + 10) % 12] + ZHI[(i + 11) % 12];
};

/** 二十四山的双山地支（壬子、癸丑、艮寅……乾亥同宫）；冲山按此支论。 */
export const SHAN_ZHI: Record<string, string> = Object.fromEntries([...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'].map((s, i, a) => [s, ZHI.includes(s) ? s : a[i + 1]]));
const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
/** 八卦纳甲（含三合）：阴府太岁临某卦，其纳甲之山同忌。shortcut: 按通行纳甲取山，协纪阴府条孙本原文缺，待原文补核。 */
const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
const GUA_SHAN: Record<string, string> = { 坎: '子', 离: '午', 震: '卯', 兑: '酉' };
/** 洛书顺飞次序：中、乾、兑、艮、离、坎、坤、震、巽。 */
const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
const STAR = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];

export const SHAN_ZHONG = new Set<EventId>(['dongtu', 'xiuzao', 'shangliang', 'anmen', 'gaiwu', 'pingji', 'zhuqiang', 'jiama', 'dingsang', 'shuzhu', 'kaigou', 'chuanjing', 'zuoce', 'xiuchu', 'chaiwu', 'nibi', 'caihua', 'xietu', 'cangku']);
const MING_ZHONG = new Set<EventId>(['jiaqu', 'dinghun', 'guanji', 'shangren', 'kaiye', 'chuxing', 'qiyue', 'banjia', 'maifang', 'anchuang', 'anzao', 'ruxue', 'kaoshi', 'qiuyi', 'shoucai', 'jiechu', 'xingfan', 'fenjia', 'yangzi', 'jiebai', 'susong', 'shangshu', 'shoufeng', 'qiusi', 'xingchuan']);
const ZANG = new Set<EventId>(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji']);
/** 命重而兼看坐山大凶（Y5）：入宅、安床、作灶。 */
const MING_SHAN = new Set<EventId>(['banjia', 'anchuang', 'anzao']);
/** 以女命为主（永吉、剋择讲义）。 */
const NV_MING = new Set<EventId>(['anchuang', 'anzao']);

/** 葬事里在家办、不看坟坐山的（1.27.0，D-0023 第 7 点；1.28.0 加入殓、出殡与按过世的人算的祭祀）。 */
export const FEN_NO = new Set<EventId>(['chengfu', 'chuling', 'rulian', 'chubin', 'jisi', 'anling']);
/**
 * 类别。1.28.0（D-0024 第 6 点，R-YXJ-1R0-006）：祭祀拜神（头七、做七等）填了过世的人的生年，和安葬同为葬事、以亡命为主；
 * 没填过世的人照旧按通用（主事人）算。
 */
export const classOf = (e: EventId, zhu?: Pick<Zhu, 'wang'>): XzClass => (e === 'jisi' && zhu?.wang ? '葬事' : SHAN_ZHONG.has(e) ? '山重' : MING_ZHONG.has(e) ? '命重' : ZANG.has(e) ? '葬事' : '通用');
/** 落枕空亡（贴身空亡；《永吉通书》卷十三书页 484「大小殡殓亦忌」，《鳌头通书》卷四「入殓犯主冷退」）：亥戌未人忌卯辰、辰巳子人午未、丑酉申人酉戌、寅午卯人子丑。 */
const LUOZHEN: Record<string, string> = { 亥: '卯辰', 戌: '卯辰', 未: '卯辰', 辰: '午未', 巳: '午未', 子: '午未', 丑: '酉戌', 酉: '酉戌', 申: '酉戌', 寅: '子丑', 午: '子丑', 卯: '子丑' };
/**
 * 本命日（日柱与主事人生年同干支）只提醒的事（1.28.0，D-0024 第 19 点追加，R-YXJ-1R0-019）：入宅（《鳌头通书》入宅表、《造命宗镜集》卷十一）、
 * 竖造（《宗镜》卷六「竪造大忌本命日」）、上官（《永吉通书》《象吉通书》）。《协纪辨方书》卷三十四说只见于通书、不作通忌，所以不改等级。
 */
const BENMING: Partial<Record<EventId, string>> = { banjia: '入宅', xiuzao: '竖造', shangliang: '竖造', shuzhu: '竖造', dingsang: '竖造', jiama: '竖造', gaiwu: '竖造', shangren: '上官' };
/** 冲过世的人降一等的事（1.27.0 安葬；1.28.0 出殡，《永吉》忌亡人本命冲尅日）；其余葬事冲过世的人只提醒。 */
const WANG_DOWN = new Set<EventId>(['anzang', 'chubin']);

const KS = KAISHAN.years as Record<string, { 岁破: string; 三煞: string; 坐煞: string; 年克山家: string; 冬至后年克山家: string; 阴府太岁: string }>;

/** 冬至后变运的金山（年表写作乾亥兑丁）。 */
const JIN_SHAN = '乾亥兑丁';
function afterDongzhi(date: string, f: DayFacts): boolean {
  if (f.monthNo === 12) return true;
  if (f.monthNo !== 11) return false;
  const [y, m] = date.split('-').map(Number);
  if (m === 1) return true;
  // 1.29.0（D-0025 第 2 条，程序错）：本年年底的冬至键名是 DONG_ZHI；「冬至」是上一年的冬至（原来大雪到冬至前一天被当成冬至后）
  const dz = Solar.fromYmd(y, 12, 1).getLunar().getJieQiTable()['DONG_ZHI'] as { toYmd(): string };
  return date >= dz.toYmd();
}

/** 坐山当年受克（开山凶）：岁破、三煞、坐煞、年克山家、阴府太岁。 */
export function shanNianSha(shan: string, date: string, f: DayFacts): string[] {
  const y = KS[f.yearGanzhi];
  const out: string[] = [];
  // 1.26.0（D-0022 第 15 点）：岁破只按本山。《协纪》年表（卷十四起）「岁破午」只列一支，不并同宫的干维山（双山只用于五行、通天窍）
  if (y.岁破 === shan) out.push(`岁破（${f.yearZhi}年冲${shan}）`);
  if (y.三煞.includes(shan) || y.坐煞.includes(shan)) out.push(`坐三煞（${f.yearGanzhi}年三煞在${y.三煞}、坐煞${y.坐煞}）`);
  // 1.29.0（D-0025 第 2 条，R-YXJ-1S0-002）：金山（乾亥兑丁）冬至后墓运已改——冬至到立春前一天只按冬至后的新运判年克（换用，不两套一起算）；
  // 《协纪》卷二墓龙变运按语「岁君未更而墓运已改」，《鳌头》卷九丙午「乾亥兌丁山冬至後不剋」。其余二十山不变运
  const dzAfter = afterDongzhi(date, f);
  const ke = (dzAfter ? [...[...y.年克山家].filter((c) => !JIN_SHAN.includes(c)), ...y.冬至后年克山家] : [...y.年克山家]).map((c) => GUA_SHAN[c] ?? c);
  // 第十三轮回归 k 新发现 1：金山只在冬至前（或只在冬至后）克的，原话带上是哪一段，页面不再说「整年都在」
  const inList = (s: string) => [...s].map((c) => GUA_SHAN[c] ?? c).includes(shan);
  const seg = !JIN_SHAN.split('').map((c) => GUA_SHAN[c] ?? c).includes(shan) ? '' : dzAfter ? (inList(y.年克山家) ? '' : '，冬至起到立春前一天') : inList(y.冬至后年克山家) ? '' : '，到冬至前一天';
  if (ke.includes(shan)) out.push(`年克山家（${f.yearGanzhi}年${seg}）`);
  const yin = [...y.阴府太岁].filter((g) => NAJIA[g].includes(shan));
  if (yin.length) out.push(`阴府太岁（${f.yearGanzhi}年在${y.阴府太岁}）`);
  return out;
}

/** 年家五黄所到之宫（洛书顺飞）。 */
export function wuhuangGong(year: number): string {
  const n = STAR.indexOf(nianZibai(year).star) + 1;
  return FEI[(5 - n + 9) % 9];
}

const gzOk = (s?: string) => !!s && s.length === 2 && GAN.includes(s[0]) && ZHI.includes(s[1]) && (GAN.indexOf(s[0]) % 2 === ZHI.indexOf(s[1]) % 2);
export const validZhu = (z: Zhu) => (!z.gz || gzOk(z.gz)) && (!z.nv || gzOk(z.nv)) && (!z.wang || gzOk(z.wang)) && (!z.shan || !!SHAN_ZHI[z.shan]) && (!z.fen || !!SHAN_ZHI[z.fen]) && (!z.jian || /^兼[子丑寅卯辰巳午未申酉戌亥]{2}$/.test(z.jian));
const SIKU = '辰戌丑未';
/** 四维山的两个兼向（同 src/domain/pro.ts SHAN_JIAN）：「兼丑未」＝坐艮兼丑、向坤兼未，坐的一侧是第二个字。 */
const SIWEI_JIAN: Record<string, string[]> = { 艮: ['兼丑未', '兼寅申'], 巽: ['兼辰戌', '兼巳亥'], 坤: ['兼未丑', '兼申寅'], 乾: ['兼戌辰', '兼亥巳'] };
/** 天罡四杀限山（《剋择讲义》书页 548、674）：丑、未杀忌葬甲乙庚辛山，辰、戌杀忌葬丙丁壬癸山。 */
const SISHA_SHAN: Record<string, string> = { 丑: '甲乙庚辛', 未: '甲乙庚辛', 辰: '丙丁壬癸', 戌: '丙丁壬癸' };
/** 亡命的人命忌（D-0025 第 11 点）：[等级, 原话]。 */
function renming(event: EventId, wang: string, f: DayFacts): ['veto' | 'minor' | 'note', string][] {
  const x = xianming(wang);
  if (!x) return [];
  const zang = event === 'anzang';
  const out: ['veto' | 'minor' | 'note', string][] = [];
  // 不写过世的人生年的干支（页面、分享不出家里人的出生年干支）
  const tail = zang ? '' : '（这件事只提醒）';
  if (x.寸土无光 === f.ganzhi) out.push([zang ? 'veto' : 'note', `寸土无光（这天冲过世的人的生年、纳音又相剋，《剋择讲义》说勿用）${tail}`]);
  if (x.真三杀 === f.ganzhi) out.push([zang ? 'minor' : 'note', `真三杀（过世的人的生年忌这天，《剋择讲义》）${tail}`]);
  // 第十二轮回归 j1 新发现 6：其他丧事也提醒（D-0025 第 11 点「其他丧事这几样都只提醒」）
  if (x.入地空亡 === f.ganzhi) out.push([zang ? 'minor' : 'note', `入地空亡（过世的人的生年忌这天，《剋择讲义》：诸空亡只忌安葬）${tail}`]);
  if (x.三刑 && x.三刑.includes(f.zhi)) out.push(['note', `三刑：这天和过世的人的生年相刑（《剋择讲义》说取三合、六合、贵人可化，只提醒）`]);
  if (x.回头贡杀 && [...x.回头贡杀].every((z) => [f.yearZhi, f.monthZhi, f.zhi].includes(z))) out.push(['note', `回头贡杀：过世的人的生年忌年月日时${x.回头贡杀}三字全，这天年月日已全（只提醒）`]);
  // 1.30.0（ZHENGLI 16A-05，D-0026；R-YXJ-1T0-007）：箭刃全、冷地空亡、禄去空亡书都说可以制化——只提醒，只看安葬（书页 566「诸空亡只忌安葬」）
  if (zang) {
    const jr = [...(x.箭刃 ?? '')];
    const seen = jr.filter((z) => [f.yearZhi, f.monthZhi, f.zhi].includes(z));
    if (jr.length === 2 && seen.length === 2) out.push(['note', `箭刃全：过世的人的生年忌${jr.join('、')}两字全见，这天年月日已全（书说宜太阳、贵人或三合六合化解，只提醒）`]);
    else if (jr.length === 2 && seen.length === 1) out.push(['note', `箭刃：过世的人的生年忌${jr.join('、')}两字全见，这天年月日已见${seen[0]}，下葬的时辰勿取${jr.find((z) => z !== seen[0])}时（单见可化，只提醒）`]);
    if ([x.冷地空亡1, x.冷地空亡2, x.冷地空亡3].includes(f.ganzhi)) out.push(['note', '冷地空亡：过世的人的生年忌这天（书说只忌日不忌时；下葬前在墓穴里先焚化金帛或草把再进葬就吉，只提醒）']);
    if (x.禄去空亡 === f.ganzhi) out.push(['note', '禄去空亡：过世的人的生年忌这天（书说取禄位的时辰或用禄位填实可以化解，只提醒）']);
  }
  return out;
}
/** 月家三煞（《协纪辨方书》卷六）：寅午戌月在亥子丑，亥卯未月在申酉戌，申子辰月在巳午未，巳酉丑月在寅卯辰。 */
const YUE_SANSHA: Record<string, string> = { 寅午戌: '亥子丑', 亥卯未: '申酉戌', 申子辰: '巳午未', 巳酉丑: '寅卯辰' };
const YUE_SANSHA_EV = new Set<EventId>(['xiuzao', 'anzang']);
/** 《铅弹子》卷二、卷七消灭日（书页 85、402–413）：农历日段内，忌日干之日，被消灭卦纳甲之山忌造葬。 */
const XIAOMIE: [number, number, string, string][] = [[3, 7, '庚', '坤'], [8, 12, '丁', '震'], [13, 17, '甲', '兑'], [18, 22, '辛', '乾'], [23, 27, '丙', '巽'], [28, 2, '乙', '艮']];
const inSeg = (d: number, a: number, b: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);

// ---- 1.32.0（D-0028 Q05–Q08、Q34）造葬坐山另看的几样（只管竖造、新安葬；修方、附葬祖坟不论）
/** 洪範五行（《地理五诀》等五家五行表，B090）与山家墓运：墓支按洪範五行，干按年干五虎遁；金山墓在丑，冬至前按五鼠遁取丑。 */
const HONGFAN: Record<string, string> = { 壬: '火', 子: '水', 癸: '土', 丑: '土', 艮: '木', 寅: '水', 甲: '水', 卯: '木', 乙: '火', 辰: '水', 巽: '水', 巳: '木', 丙: '火', 午: '火', 丁: '金', 未: '土', 坤: '土', 申: '水', 庚: '土', 酉: '金', 辛: '水', 戌: '水', 乾: '金', 亥: '金' };
const MU_ZHI: Record<string, string> = { 水: '辰', 土: '辰', 木: '未', 火: '戌', 金: '丑' };
const WUHU = '丙戊庚壬甲'; // 五虎遁：甲己年丙寅……
const nayinWx = (gz: string) => ((LunarUtil as unknown as { NAYIN: Record<string, string> }).NAYIN[gz] ?? '').slice(-1);
function muyun(shan: string, yearGan: string, dzAfter: boolean): string {
  const m = MU_ZHI[HONGFAN[shan]];
  const gi = GAN.indexOf(yearGan) % 5;
  if (m === '丑' && !dzAfter) return GAN[(GAN.indexOf(WUSHU[gi]) + 1) % 10] + '丑';
  return GAN[(GAN.indexOf(WUHU[gi]) + ((ZHI.indexOf(m) - 2 + 12) % 12)) % 10] + m;
}
/** 坐山被这根柱（月柱、日柱、时柱）的纳音所克：克山家墓运纳音。 */
const keShanJia = (pillar: string, shan: string, yearGan: string, dzAfter: boolean) => KE[nayinWx(pillar)] === nayinWx(muyun(shan, yearGan, dzAfter));
/** 吊替八煞（《铅弹子》）：各宫忌的干支。 */
const BASHA: Record<string, string[]> = { 坎: ['戊辰', '戊戌'], 坤: ['乙卯'], 震: ['庚申'], 巽: ['辛酉'], 乾: ['壬午'], 兑: ['丁巳'], 艮: ['丙寅'], 离: ['己亥'] };
/** 各消灭日段尤忌的干支（《铅弹子》，与 XIAOMIE 同序）。 */
const XIAOMIE_YOU = ['庚子', '丁卯', '甲辰', '辛丑', '丙午', '乙卯'];
const ZAOZANG = (event: EventId, ui?: EventId) => (event === 'xiuzao' || event === 'anzang') && ui !== 'xiufang' && ui !== 'fuzang';
/**
 * 1.33.0（D-0030 第 1 条，R-YXJ-1W0-001）：《永吉通书》卷八各山「避忌」天星地曜（天地凶曜）——日柱干支同五行、又克坐山正五行
 * （二十四山 22 山照录与此合；甲山印「庚甲辛」、亥山印「壬辰」为原书误，按此推作庚申辛酉、戊辰）。
 */
const TXDY: Record<string, string> = { 水: '戊辰戊戌己丑己未', 土: '甲寅乙卯', 木: '庚申辛酉', 火: '壬子癸亥', 金: '丙午丁巳' };
const ZHI_WX: Record<string, string> = { 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
/** 坐山正五行：干从干、支从支、四维从卦。 */
const shanWx = (s: string) => WX_GAN[s] ?? ZHI_WX[s] ?? GONG_WX[s as keyof typeof GONG_WX];
/** 紫白星五行（一白水……九紫火）与星到宫的生旺退死煞（《铅弹子》书页 440：星生宫生、比旺、宫生星退、宫克星死、星克宫煞）。 */
const STAR_WX = '水土木木土金金土火';
const starRel = (star: number, gong: string) => {
  const a = STAR_WX[star - 1], b = GONG_WX[gong as keyof typeof GONG_WX];
  return a === b ? '旺' : SHENG[a] === b ? '生' : SHENG[b] === a ? '退' : KE[b] === a ? '死' : '煞';
};
/** 中宫星 c（1–9）顺飞，到宫 g 的星。 */
const starAt = (c: number, g: string) => ((c - 1 + FEI.indexOf(g)) % 9) + 1;
/** 九星中宫数的本宫（暗建）。 */
const BENGONG = ['坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
// 只提醒的几样（Q09、Q11、Q12、Q19、Q70；《永吉通书》卷十二起例，B089-j12-shensha.json）
/** 戊己杀（戊己都天）：按年干占的地支。 */
const WUJI: Record<string, string> = { 甲: '辰巳', 乙: '寅卯子丑', 丙: '戌亥', 丁: '申酉', 戊: '午未', 己: '辰巳', 庚: '寅卯子丑', 辛: '戌亥', 壬: '申酉', 癸: '午未' };
/** 正阴符：按天干占的卦。 */
const YINFU: Record<string, string> = { 甲: '艮巽', 乙: '乾兑', 丙: '坤坎', 丁: '离', 戊: '震', 己: '艮巽', 庚: '乾兑', 辛: '坤坎', 壬: '离', 癸: '震' };
/** 马前六害：按年支占的向（干）。 */
const MAQIAN: Record<string, string> = { 子: '甲', 丑: '壬', 寅: '庚', 卯: '丙', 辰: '甲', 巳: '壬', 午: '庚', 未: '丙', 申: '甲', 酉: '壬', 戌: '庚', 亥: '丙' };
/** 李广箭：八干山逢年、月、日支见刃。 */
const LIGUANG: Record<string, string> = { 壬: '子午', 癸: '丑未', 甲: '卯酉', 乙: '辰戌', 丙: '子午', 丁: '丑未', 庚: '卯酉', 辛: '辰戌' };
const SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
const LUOSHU = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
/** 小儿杀：子寅辰午申戌年五起、其余九起，按节气月顺飞。 */
const xiaoerGong = (f: DayFacts) => LUOSHU[((('子寅辰午申戌'.includes(f.yearZhi) ? 5 : 9) - 1 + (f.monthNo - 1)) % 9) + 1];
const guaOf = (g: string) => [...g].map((x) => GUA_SHAN[x] ?? x);
/** 时辰：新安葬时柱纳音克山家，竖造、新安葬时柱逢坐山八煞，判凶（日子等级不变）。i：子时 0 … 亥时 11。 */
export function zaoZangHour(event: EventId, zhu: Zhu | undefined, f: DayFacts, i: number, ui?: EventId): string | null {
  if (!ZAOZANG(event, ui)) return null;
  const shan = event === 'anzang' ? zhu?.fen : zhu?.shan;
  if (!shan || !SHAN_ZHI[shan]) return null;
  const hp = GAN[(GAN.indexOf(WUSHU[GAN.indexOf(f.gan) % 5]) + i) % 10] + ZHI[i];
  if (event === 'anzang' && keShanJia(hp, shan, f.yearGan, afterDongzhi(f.date, f))) return `这个时辰（${hp}）的纳音克坟的坐山，新安葬不用`;
  if (BASHA[GONG[shan]].includes(hp)) return `这个时辰（${hp}）是${event === 'anzang' ? '坟' : '房子'}坐向的八煞，不用`;
  return null;
}

/** 给在世的人做的丧葬事（D-0026 第 6 条）：做寿材、修生基。 */
const LIVING = new Set<EventId>(['shoumu', 'shengji']);
const JIAZI60 = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
/** 寿命建破魁罡年（书页 609）：从本命地支起遊魂顺行到太岁，遊魂、黄泉、催尸、灭魂四年（相隔三位）。 */
export const jianpoYear = (gz: string, yearZhi: string) => (ZHI.indexOf(yearZhi) - ZHI.indexOf(gz[1]) + 12) % 12 % 3 === 0;
const JIANPO_NAME = ['遊魂', '黄泉', '催尸', '灭魂'];
/** 上马杀年（书页 615）：岁数（虚岁）一岁巳、二岁午、三岁未、四岁申四宫轮，值午为上马杀——岁数除四余二；60 是 4 的倍数，只凭生年与当年干支就能算。 */
export const shangmaYear = (gz: string, yearGz: string) => ((JIAZI60.indexOf(yearGz) - JIAZI60.indexOf(gz) + 60) % 60 + 1) % 4 === 2;
/**
 * 做寿材、修生基按在世的人的生年（D-0026 第 6 条；《剋择讲义》书页 609–616）：
 * 建破魁罡年「大忌开生坟、合寿木」、上马杀年「单忌合寿木」——不能用；寿生坟寿木年全忌（610–614，60 命 × 9 栏，书题「全忌」无大字）照俗忌降一等；合寿木杀方只提醒。
 * 上马杀日要实际岁数，服务器不收生日，在手机上算（src/domain/shangma.ts）。10 岁以下书未说，不判（这里凭干支看不出几十岁，按年份 mod 4 算）。
 */
function shoumuOf(event: EventId, gz: string, f: DayFacts): ['veto' | 'minor' | 'note', string][] {
  const out: ['veto' | 'minor' | 'note', string][] = [];
  if (jianpoYear(gz, f.yearZhi)) out.push(['veto', `寿命建破魁罡年（今年${f.yearZhi}年逢本命起「${JIANPO_NAME[(ZHI.indexOf(f.yearZhi) - ZHI.indexOf(gz[1]) + 12) % 12 / 3]}」，《剋择讲义》大忌开生坟、合寿木）`]);
  if (event === 'shoumu' && shangmaYear(gz, f.yearGanzhi)) out.push(['veto', '上马杀年（今年岁数逢上马杀，《剋择讲义》大忌合寿木，修生基不拘）']);
  const x = shoumuMing(gz);
  if (!x) return out;
  const yd = [f.yearZhi, f.monthZhi, f.zhi];
  const hits = [
    x.日时相冲 === f.zhi && `日冲本命（${f.zhi}日）`,
    x.日时三杀 === f.zhi && `日逢本命三杀（${f.zhi}日）`,
    x.日犯三刑 && x.日犯三刑.includes(f.zhi) && `日犯本命三刑（${f.zhi}日）`,
    x.箭刃双全 && [...x.箭刃双全].every((z) => yd.includes(z)) && `箭刃双全（年月日见${[...x.箭刃双全].join('、')}）`,
    x.回头贡杀 && [...x.回头贡杀].every((z) => yd.includes(z)) && `回头贡杀（年月日${x.回头贡杀}三字全）`,
    x.日犯三合 && x.日犯三合.includes(f.zhi) && `日犯三合（${f.zhi}日）`,
    x.日月入墓 && (x.日月入墓 === f.zhi || x.日月入墓 === f.monthZhi) && `日月入墓（${x.日月入墓}）`,
    x.本命忌日 === f.ganzhi && '本命忌日（日柱与生年同干支）',
  ].filter((v): v is string => !!v);
  if (hits.length) out.push(['minor', `寿生坟寿木年全忌：${hits.join('、')}（《剋择讲义》按做的那位的生年，只这一部书说，降一等）`]);
  if (event === 'shoumu' && x.合寿木杀方) out.push(['note', `合寿木杀方：做寿材的地方避开${x.合寿木杀方}（《剋择讲义》）`]);
  return out;
}
/** 1.32.0（D-0028 Q74 第 2 条、Q54、Q76、Q77）：竖造、新安葬坐山只提醒的几样（R-YXJ-1V0-011）。 */
const LISHI: Record<string, string> = { 寅: '巽', 卯: '巽', 辰: '巽', 巳: '坤', 午: '坤', 未: '坤', 申: '乾', 酉: '乾', 戌: '乾', 亥: '艮', 子: '艮', 丑: '艮' };
const SHAN_KONG: Record<string, string> = { 子: '乙卯己未癸亥', 丑: '甲寅戊午庚申', 寅: '辛亥甲辰戊申壬子', 卯: '壬子癸丑乙巳', 巳: '壬寅癸卯丙申戊戌乙未己亥', 午: '辛卯丁亥己丑', 未: '甲申戊子庚寅', 申: '乙亥己卯庚辰甲戌戊寅壬午', 酉: '丙子丁丑辛巳', 亥: '丙寅丁卯壬申乙丑己巳癸酉' };
const FUTIAN: [string, string][] = [['甲己辛', '丙壬'], ['乙庚戊', '丁癸'], ['丙癸', '乙辛'], ['丁壬', '庚甲']];
const GUANFU: Record<string, string> = { 申子辰: '亥', 亥卯未: '寅', 寅午戌: '巳', 巳酉丑: '申' };
const HUANJIA: Record<string, string> = { 乾: '甲', 坤: '乙', 艮: '丙', 巽: '辛', 震: '庚', 兑: '丁', 离: '壬', 坎: '癸' };
/**
 * 金神七煞（《铅弹子》卷七书页 435）：该干五虎遁得庚、辛两月所临之支——甲己午未、乙庚辰巳、丙辛寅卯子丑、丁壬戌亥、戊癸申酉
 * （戊癸印「戌亥」，按五虎遁推为申酉，见 docs/sources/books/B091/yiwu.md Y25）。书说「在年忌方，在月日忌山」：这里只看月干、日干到坐山。
 */
const JINSHEN: Record<string, string> = { 甲: '午未', 己: '午未', 乙: '辰巳', 庚: '辰巳', 丙: '寅卯子丑', 辛: '寅卯子丑', 丁: '戌亥', 壬: '戌亥', 戊: '申酉', 癸: '申酉' };
function tip28(shan: string, f: DayFacts, yy: number, mingGz?: string): (string | false)[] {
  const sz = SHAN_ZHI[shan];
  const wh = wuhuangGong(yy);
  return [
    GONG[shan] === wh && LISHI[f.yearZhi] === wh && '五黄会力士',
    '卯子酉午'[ZHI.indexOf(f.yearZhi) % 4] === shan && '炙退',
    !!SHAN_KONG[shan]?.match(/../g)!.includes(f.ganzhi) && '山命贵空禄空财空',
    daoShan(f.monthGanzhi, shan)[1] === sz && '宅长煞',
    FUTIAN.some(([g, s]) => g.includes(f.yearGan) && s.includes(shan)) && '浮天空亡',
    GUANFU[Object.keys(GUANFU).find((k) => k.includes(f.yearZhi))!] === sz && '飞天官符',
    daoShan(f.monthGanzhi, shan) === f.yearGanzhi && '太岁煞',
    daoShan(f.yearGanzhi, shan) === f.monthGanzhi && '月建煞',
    ZHI[(ZHI.indexOf(f.yearZhi) + 2) % 12] === sz && '丧门',
    KE[WX_GAN[f.gan]] === WX_GAN[daoShan(f.monthGanzhi, shan)[0]] && '外犯内',
    daoShan(f.ganzhi, shan)[0] === HUANJIA[GONG[shan]] && '飞吊还家',
    // 全面检查 2026-12-15（D-0028 Q77「全部只提醒」，卷七书页 435–438 三样补落）
    [f.monthGanzhi[0], f.gan].some((g) => JINSHEN[g].includes(sz)) && '金神七煞（月、日）',
    ZHI[(ZHI.indexOf(f.yearZhi) + 11) % 12] === sz && '病符',
    !!mingGz && benmingZuo(shan, f, mingGz),
  ];
}
/**
 * 本命真禄、真马、真贵人（1.35.0，创始人 2026-12-15「真贵、真马给我弄好，没依据就去查」）：都以生年干五虎遁取「支干俱全」的干支——
 * 《协纪》卷三十三「本命飞遁真禄、真贵、真马，以太岁入中宫遁到山向中宫，造、葬、安床、入宅俱大吉」（例：甲子生人，乙丑年丙寅到乾、辛未到坤、丁丑到艮），
 * 卷七引《宗镜》「先以五虎遁寻本年禄马干支为真禄马，次以月建入中宫寻……」；《永吉》《鳌头》《选择求真》同。《铅弹子》表贵人分岁、日两说，岁（五虎遁）即此法，日是日主用的。
 * 实现在 src/domain/benmingFei.ts。
 */
export { zhenLu, zhenLuMaGui };
/** 今年（太岁入中）、本月（月建入中）顺飞，本命真禄马贵人到坐山或向首所在宫的（顺飞同《协纪》用《宗镜》法；《永吉》月家夏至后逆飞一说不取）。 */
export function zhenDao(shan: string, f: DayFacts, gz: string): string[] {
  const xiang = SHAN24[(SHAN24.indexOf(shan) + 12) % 24];
  const out: string[] = [];
  for (const [when, zhong] of [['今年', f.yearGanzhi], ['本月', f.monthGanzhi]] as const) {
    for (const [where, s] of [[`坐${shan}山`, shan], [`向首${xiang}`, xiang]] as const) {
      const hit = zhenLuMaGui(gz).filter(([, x]) => feiGong(zhong, x) === GONG[s]);
      for (const x of [...new Set(hit.map(([, x]) => x))]) out.push(`${when}（${zhong}入中）${x}到${where}（${[...new Set(hit.filter(([, y]) => y === x).map(([n]) => n))].join('、')}）`);
    }
  }
  return out;
}
/** 本命座（卷七书页 438）：宅长本命干支被年、月、日柱吊到坐山（「宅长庚午命，甲子年太岁入中庚午到坤……皆为本命的煞；日时皆然」）。 */
function benmingZuo(shan: string, f: DayFacts, mingGz: string): string | false {
  const at = [daoShan(f.yearGanzhi, shan) === mingGz && '年', daoShan(f.monthGanzhi, shan) === mingGz && '月', daoShan(f.ganzhi, shan) === mingGz && '日'].filter(Boolean);
  return at.length > 0 && `本命座（${at.join('、')}）`;
}
/** 《地理铅弹子砂水要诀》二十四山所喜干支（纳甲、禄、贵、合、印、比旺；书页 397–414）。 */
const XIGAN: Record<string, string> = { 壬: '壬午丙午甲午壬申壬子丁亥辛亥癸亥丁卯辛卯癸卯丁巳辛巳癸巳丁酉辛酉癸酉', 子: '戊子戊申癸亥癸巳癸丑辛巳丁巳丙子庚子辛丑壬申庚申壬子', 癸: '戊子壬子丙子庚子丁卯癸卯丁巳癸巳戊申戊午庚申庚午癸亥', 丑: '丁酉丁巳丁亥丁丑甲子甲申戊子戊申丙子丙申壬子壬申己酉己亥己巳丙辰戊辰己丑', 艮: '丙午丙辰丙子丙戌丙申丁巳辛巳乙巳癸巳己巳辛酉辛亥乙亥乙酉丁酉丁亥丁丑辛未辛丑乙丑乙未丁未癸酉癸亥戊辰戊戌戊子戊午己未己丑', 寅: '壬寅己未己丑己卯己亥癸亥乙亥癸未癸丑癸卯甲戌壬子甲寅乙卯', 甲: '甲寅甲辰甲子戊寅己未癸未乙未辛未己丑癸丑乙丑辛丑己亥己卯壬子癸亥癸卯乙卯', 卯: '庚戌庚寅乙丑己丑癸丑乙未己未癸未戊戌甲戌乙亥癸亥己亥壬戌癸卯甲寅乙卯', 乙: '乙亥乙未乙丑庚申戊申甲申壬申庚子戊子甲子壬子庚寅庚午癸亥壬寅壬午甲寅乙卯', 辰: '戊辰戊午戊申戊子丁巳己巳癸巳庚子癸丑癸未丁丑丁未己丑己未庚申癸酉己酉丁酉丙午丁亥', 巽: '辛卯辛亥辛未辛丑乙卯癸卯丙午丙寅戊午戊寅壬午壬寅甲午甲寅壬子壬申甲申丙申甲子丙子丙辰癸亥乙亥', 巳: '丁酉丁巳丁卯甲午丙午庚午辛巳乙酉辛酉丙申甲申庚申乙巳乙卯', 丙: '丙寅丙午丙申乙巳辛巳丁巳辛酉乙酉丁酉辛亥乙亥丁亥辛卯乙卯', 午: '壬午壬申壬寅己酉己巳乙卯丁卯辛卯乙巳丁巳辛巳丙申甲申庚申辛酉丁酉丁未辛未己未甲寅丙寅庚寅甲午丙午', 丁: '丁酉丁巳丁卯丁亥壬午甲午丙午庚午辛亥辛酉壬申壬寅甲寅甲申辛巳', 未: '庚午庚辰庚申丙午甲午壬午乙未己未癸未丙申壬申戊申癸卯辛卯己卯丁卯癸亥己亥辛亥丁巳丙辰己巳戊午戊辰', 坤: '乙巳乙未乙亥乙丑庚午壬午丙午甲午戊申丙申甲申壬申戊子庚子壬子甲子庚申庚辰丁巳丙子丙辰戊辰戊戌戊午己巳己未', 申: '戊子戊申戊午癸巳己巳乙巳庚子甲子癸未乙未己未辛未癸丑乙丑己丑辛丑辛巳癸卯乙卯己卯辛卯戊辰戊戌庚申辛酉', 庚: '乙卯辛卯己丑乙丑辛丑乙未己未辛未乙酉己卯己酉庚申辛酉', 酉: '丁酉丁未丁丑丁亥丙午甲午壬午庚午丙寅壬寅甲寅庚寅辛亥辛酉戊辰庚辰甲辰丙辰戊申戊午戊寅庚申', 辛: '辛卯辛丑辛未辛亥戊午庚午甲午丙午戊寅庚寅甲寅丙寅丙辰丙申戊辰戊申庚申', 戌: '壬午壬申壬子壬寅丁亥癸亥己亥丁巳癸巳己巳丁卯癸卯己卯戊午戊寅丙午戊戌戊子', 乾: '甲寅甲辰甲申甲戌甲子壬申壬寅壬戌壬辰庚寅戊寅丁亥己亥乙亥辛亥己未乙未癸未辛未己丑乙丑癸丑辛丑丁巳己巳乙巳辛巳丁卯己卯乙卯辛卯己酉庚申辛酉', 亥: '庚寅庚子庚午辛亥丁亥癸亥辛卯丁卯癸卯壬寅丙寅甲寅辛酉壬子丙子' };
/** 某日某事的相主扶山。ming：本命生年干支（婚嫁传女命）。 */
export function xiangzhuOf(date: string, event: EventId, f: DayFacts, zhu: Zhu, ming0?: string, ui?: EventId): XiangzhuResult {
  const cls = classOf(event, zhu);
  // 1.27.0（D-0023 第 6 点）：丧事填了过世的人按过世的人看（wang）；只填主祭的人（gz）的，冲主祭只提醒
  // 1.30.0（D-0026 第 6 条）：做寿材、修生基是给在世的人做，按在世的那位（为谁办选的，没选按「我家」本人）算，不按过世的人（AI 推定，请创始人确认）
  const wang = cls === '葬事' && !LIVING.has(event) && !!zhu.wang && gzOk(zhu.wang);
  const ming = ming0 ?? (wang ? zhu.wang : NV_MING.has(event) ? zhu.nv || zhu.gz : zhu.gz);
  const r: XiangzhuResult = { cls, veto: [], minor: [], good: [], notes: [], ming: false, fushan: false, mingGood: false, shanGood: false, score: 0 };
  let w = 0;
  let rk = 0; // 1.33.0（D-0030）：《铅弹子》同级排前（+）排后（−），只进排序
  const monthZhi = ZHI[(f.monthNo + 1) % 12];
  // ---- 相主
  if (ming && gzOk(ming)) {
    r.ming = true;
    const [mg, mz] = [ming[0], ming[1]];
    const who = NV_MING.has(event) ? '女主人' : event === 'jiaqu' ? '女命' : cls === '葬事' ? (wang ? '亡命' : '祭主') : '事主';
    const tkdc = chong(f.zhi, mz) && ganKe(f.gan, mg);
    // 1.29.0（D-0025 第 4 点）：入座日（正八座）改按当年年支，人人都算，在 server/b050.ts（不再按过世的人的生年）
    // 1.29.0（D-0025 第 10 点，R-YXJ-1S0-010）：落枕空亡只纳音剋亡命的两个干支不选（《剋择讲义》扫地空亡，书页 550、562–566）；同地支的其余几天只提醒
    if (wang && event === 'rulian' && saodiOf(ming).includes(f.ganzhi)) r.veto.push(`落枕空亡（${mz}年生的过世的人忌${saodiOf(ming).join('、')}日入殓：落枕的日子里纳音剋命的那两天）`);
    else if (wang && event === 'rulian' && LUOZHEN[mz].includes(f.zhi)) r.notes.push(`落枕空亡：《永吉通书》按地支${LUOZHEN[mz].split('').join('、')}日都忌；《剋择讲义》只忌纳音剋命的${saodiOf(ming).join('、')}两天，这天不剋（只提醒）`);
    // 1.29.0（D-0025 第 11 点，R-YXJ-1S0-011）：按过世的人的生年（《剋择讲义》仙命表，书页 547、562–566）。安葬：寸土无光不选，真三杀、入地空亡降一等，三刑、回头贡杀只提醒；
    // 其他丧事这几样都只提醒，诸空亡只忌安葬（书页 566「破土、竖碑则不论」）
    if (wang) for (const x of renming(event, ming, f)) (x[0] === 'veto' ? r.veto : x[0] === 'minor' ? r.minor : r.notes).push(x[1]);
    if (LIVING.has(event)) for (const x of shoumuOf(event, ming, f)) (x[0] === 'veto' ? r.veto : x[0] === 'minor' ? r.minor : r.notes).push(x[1]);
    // 1.27.0（D-0023 第 5、6 点）：主祭的人、孝子被冲只提醒；过世的人天克地冲不选，只是地支相冲的安葬降一等（古书安葬忌冲亡命）
    if (LIVING.has(event)) { /* 冲本命等照寿木全忌（shoumuOf），不另说 */ }
    else if (cls === '葬事' && !wang) { if (chong(f.zhi, mz)) r.notes.push(`只提醒：日支${f.zhi}冲${who}本命${mz}${tkdc ? `（${ming}命与日柱${f.ganzhi}天克地冲）` : ''}`); }
    else if (tkdc) r.veto.push(`${who}${ming}命与日柱${f.ganzhi}天克地冲`);
    // 1.30.0（ZHENGLI 16B-23）：入殓冲过世的人只提醒，照《剋择讲义》加「能避就避」
    else if (cls === '葬事') { if (chong(f.zhi, mz)) (WANG_DOWN.has(event) ? r.minor : r.notes).push(`${WANG_DOWN.has(event) ? '' : '只提醒：'}日支${f.zhi}冲${who}本命${mz}${event === 'rulian' ? '（《剋择讲义》说宜斟酌避用，能避就避）' : ''}`); }
    else {
      // 主事人当天冲生肖：山重降一等，其余否决（同 1.20.0；创始人 2026-12-07 确认「丈夫仍不选，只妻子降等」）
      if (chong(f.zhi, mz)) (cls === '山重' ? r.minor : r.veto).push(`日支${f.zhi}冲${who}本命${mz}`);
      // 订婚定亲也看相刑（1.25.0，D-0021 第 12 点；与婚嫁同，刑新人生肖不选）
      else if (event === 'dinghun' && xingOf(mz, f.zhi)) r.veto.push(`日支${f.zhi}刑${who}本命${mz}`);
      if (f.gan === mg && chong(f.zhi, mz)) r.notes.push(`天比地冲（${f.ganzhi}对${ming}）：《协纪》忌，《永吉》以为不必忌`);
      if (REN[mg] === f.zhi) r.minor.push(`本命羊刃日（${mg}命刃在${f.zhi}）`);
      // 1.31.0（D-0027 第 4 条）：维持降一等，另说一句两说
      // 1.32.0（D-0028 Q66）：阴干羊刃三说并列（维持「禄后一位」），等级不变
      if (REN[mg] === f.zhi) r.notes.push(`两说：羊刃日《协纪》《选择求真》都忌，等级照此算；《剋择讲义》说年月日时两字全见才犯，单见可化${'乙丁己辛癸'.includes(mg) ? '。阴干的羊刃各书排法不一：这里照《协纪》（乙在辰、丁己在未、辛在戌、癸在丑）；另有书取乙寅、丁己巳、辛申、癸亥，也有书说阴干没有羊刃' : ''}`);
      // 1.32.0（D-0028 Q65）：庚年生的贵人维持丑、未，另一说寅、午只提醒
      if (mg === '庚' && '寅午'.includes(f.zhi)) r.notes.push(`两说：庚年生的人的贵人，这里照《协纪》《六壬大全》取丑、未；另有书取寅、午，照那一说这天（${f.zhi}日）是贵人日，只提醒`);
      if (SISHA[mz] === f.zhi) r.minor.push(`本命天罡四煞（${mz}命忌${f.zhi}日）`);
      if (xunKong(ming).includes(f.zhi)) r.minor.push(`本命旬空日（${ming}旬空${xunKong(ming)}）`);
      if (chong(monthZhi, mz)) r.notes.push(`月建${monthZhi}冲本命${mz}（较日冲为轻）`);
      if (chong(f.yearZhi, mz)) r.notes.push(`太岁${f.yearZhi}冲本命${mz}（今年整年留意）`);
      // 1.28.0（D-0024 第 19 点追加）：本命日只提醒（同干支才算；只同地支的不算）
      if (BENMING[event] && f.ganzhi === ming) r.notes.push(`本命日（${who}${ming}命，日柱${f.ganzhi}）：部分通书忌${BENMING[event]}`);
      // 主命喜六合，三合次之（《造命宗镜集》¶4126–4130）
      if (LIUHE[mz] === f.zhi) [w] = [w + 2, r.good.push(`日支${f.zhi}与本命${mz}六合`)];
      else if (sanhe(mz, f.zhi)) [w] = [w + 1, r.good.push(`日支${f.zhi}与本命${mz}三合`)];
      if (LU[mg] === f.zhi) [w] = [w + 1, r.good.push(`本命${mg}禄在${f.zhi}日`)];
      if (GUI[mg].includes(f.zhi)) [w] = [w + 1, r.good.push(`本命${mg}天乙贵人在${f.zhi}日`)];
      r.mingGood = r.good.length > 0;
    }
  }
  // 命重夫妻都看（1.21.0，D-0019 第 3 条）：另一方（安床、安灶看丈夫，其余看妻子）只看冲
  // 1.27.0（D-0023 第 5 点）：不主事的那一位被冲（天克地冲也一样）不降等，只提醒；订婚定亲是新人双方，另一方冲、刑仍不选（1.25.0，D-0021 第 12 点）
  const other = cls === '命重' && event !== 'jiaqu' ? (NV_MING.has(event) && zhu.nv ? zhu.gz : zhu.nv) : undefined;
  if (other && gzOk(other)) {
    r.ming = true;
    const who = NV_MING.has(event) && zhu.nv ? '事主' : '女主人';
    if (event === 'dinghun') {
      if (chong(f.zhi, other[1]) && ganKe(f.gan, other[0])) r.veto.push(`${who}${other}命与日柱${f.ganzhi}天克地冲`);
      else if (chong(f.zhi, other[1])) r.veto.push(`日支${f.zhi}冲${who}本命${other[1]}`);
      else if (xingOf(other[1], f.zhi)) r.veto.push(`日支${f.zhi}刑${who}本命${other[1]}`);
    } else if (chong(f.zhi, other[1])) r.notes.push(`只提醒：日支${f.zhi}冲${who}本命${other[1]}${ganKe(f.gan, other[0]) ? `（${other}命与日柱${f.ganzhi}天克地冲）` : ''}`);
  }
  // ---- 扶山
  // 葬事看坟的坐山（zhu.fen，出日课造葬填）；房子的坐山不用于葬事（D-0011「是住宅房屋，不是坟地」）
  // 1.27.0（D-0023 第 7 点）：成服戴孝、除灵在家里办，不看坟的坐山（只有安葬、修坟、立碑这类在坟上办的看）
  const sh0 = cls === '葬事' ? (FEN_NO.has(event) ? undefined : zhu.fen) : zhu.shan;
  const shan = sh0 && SHAN_ZHI[sh0] ? sh0 : undefined;
  // 葬事选了坐山（出日课造葬）也按山重看坐山（1.20.0，D-0018：出日课与「我家」同一套规则）
  const shanZhong = cls === '山重' || (cls === '葬事' && !!shan);
  if (shan && (shanZhong || MING_SHAN.has(event))) {
    r.fushan = true;
    const sz = SHAN_ZHI[shan];
    const nian = shanNianSha(shan, date, f);
    const [y] = date.split('-').map(Number);
    if (shanZhong) {
      // 岁破、三煞仍不宜；年克山家、阴府太岁各书有争议、有化解法，只算稍有不利（创始人 2026-12-07「放宽成稍有不利」，D-0013）
      // 年克山家：新安葬不选，竖造等仍稍有不利（1.21.0，D-0019 第 7 条；《协纪》卷三十四「新立宅舍、修造动土、逾月安葬论之」）
      const soft = (x: string) => /^阴府/.test(x) || (/^年克/.test(x) && event !== 'anzang');
      // fix14 K18：新安葬逢年克是不选（封顶凶），不是降一等——字面带上「新安葬不选」，页面各处同一说法（等级不变）
      for (const x of nian) (soft(x) ? r.minor : r.veto).push(`房子坐向（${shan}山）今年逢${x}${/^年克/.test(x) && !soft(x) ? '：新安葬不选' : ''}`);
      // 月家三煞（1.21.0，D-0019 第 7 条）：竖造、安葬坐山逢之不选。《协纪》卷六：月三煞为月建三合之冲三支，伏兵、大祸月家弗论
      const ys = YUE_SANSHA[Object.keys(YUE_SANSHA).find((k) => k.includes(monthZhi))!];
      if (YUE_SANSHA_EV.has(event) && ys.includes(shan)) r.veto.push(`房子坐向（${shan}山）本月逢月三煞（${monthZhi}月三煞在${ys}）`);
      // 1.32.0（D-0028 Q81）：补反方
      if (YUE_SANSHA_EV.has(event) && ys.includes(shan)) r.notes.push('两说：月家三煞这里照《协纪辨方书》不选；《天元乌兔经》引《永吉通书》说三煞只有年家才有，月家三煞不必论');
      // 1.29.0（D-0025 第 3 点，R-YXJ-1S0-003）：四维山（艮巽坤乾）兼向一侧逢三煞——选了兼向的不选；只定到大方向的提醒请师傅定兼向（《剋择讲义》书页 643 等、《永吉》卷八）
      if (SIWEI_JIAN[shan]) {
        const sanSha = KS[f.yearGanzhi].三煞;
        const jian = zhu.jian && SIWEI_JIAN[shan].includes(zhu.jian) ? zhu.jian : '';
        if (jian && sanSha.includes(jian[1])) r.veto.push(`房子坐向（${shan}山）今年逢兼向三煞（${jian}：${jian[1]}一侧落在今年三煞${sanSha}）`);
        else if (!jian) for (const j of SIWEI_JIAN[shan].filter((x) => sanSha.includes(x[1]))) r.notes.push(`坐向没定兼向：坐${shan}山若${j.slice(0, 2)}，${j[1]}一侧落在今年三煞${sanSha}，造葬犯三煞，请师傅定兼向`);
      }
      // 1.29.0（D-0025 第 12 点，R-YXJ-1S0-012）：天罡四杀——安葬填了过世的人和坟的坐向，只在那八个坐向不选（年、月、日逢杀支；时辰见 xzHours）
      if (event === 'anzang' && wang && SISHA_SHAN[SISHA[zhu.wang![1]]]?.includes(shan)) {
        const sha = SISHA[zhu.wang![1]];
        const at = [f.yearZhi === sha && '年', monthZhi === sha && '月', f.zhi === sha && '日'].filter(Boolean).join('、');
        if (at) r.veto.push(`天罡四杀（${zhu.wang![1]}年生的过世的人杀在${sha}，忌葬${SISHA_SHAN[sha]}四山；这天${at}逢${sha}）`);
      }
      // 1.29.0（D-0025 第 16 点，R-YXJ-1S0-016）：坟和房子的坐向专忌，填了坐向才提醒（不改等级）
      r.notes.push(...zuoxiangNotes(event, shan, zhu.jian, f, cls === '葬事' ? zhu.wang : undefined));
      // fix14 K18：只写这天实际只降一等的那几条（新安葬逢年克是不选，不在「稍有不利」里）
      if (nian.some(soft)) r.notes.push(`${nian.filter(soft).map((x) => x.replace(/（.*$/, '')).join('、')}：《协纪》《罗经解定》照用，但《协纪》说古课犯者甚多、可化克为生、阴府各从其旺可制；《选择求真》以年克为可删，《铅弹子》以为不足信。故只算稍有不利${'乾亥酉丁'.includes(shan) && nian.some((x) => soft(x) && /^年克/.test(x)) ? '；坐乾亥兑丁的年克冬至起换用新山运' : ''}${nian.some((x) => soft(x) && /^年克/.test(x)) ? '。《罗经解定》说年克应在家长，家中没有家长的古书说不忌' : ''}${nian.some((x) => soft(x) && /^阴府/.test(x)) ? '。《造命千金歌》注把阴府列为不可轻试，比这里严' : ''}；《地理辨正疏》一派不取这些年月拘忌`);
      // 辰戌丑未山不甚忌冲（《造命宗镜集》¶5005、《协纪》）：月、日冲只提醒，岁破仍否决（D-0012 W3）
      const ku = SIKU.includes(sz);
      if (chong(monthZhi, sz)) (ku ? r.notes : r.veto).push(`本月月建${monthZhi}冲房子坐向（${shan}山）${ku ? '，这个坐向不甚忌冲' : ''}`);
      if (chong(f.zhi, sz)) (ku ? r.notes : r.minor).push(`当日${f.zhi}日冲房子坐向（${shan}山）${ku ? '，这个坐向不甚忌冲' : ''}`);
      const xm = XIAOMIE.find(([a, b, g]) => inSeg(Math.abs(f.lunarDay), a, b) && g === f.gan);
      if (xm && NAJIA[xm[3]].includes(shan)) r.notes.push(`消灭日：${xm[3]}卦纳甲之山逢${f.gan}日（《铅弹子》，造房同忌）`);
      // 1.32.0（D-0028）：竖造、新安葬坐山另看的几样
      if (ZAOZANG(event, ui)) {
        const dzA = afterDongzhi(date, f);
        // Q05：月柱纳音克山家墓运纳音，降一等；Q06：日柱克只提醒
        if (keShanJia(f.monthGanzhi, shan, f.yearGan, dzA)) r.minor.push(`月克山家（${f.monthGanzhi}月纳音克${shan}山）`);
        else if (keShanJia(f.ganzhi, shan, f.yearGan, dzA)) r.notes.push(`日克山家（${f.ganzhi}日纳音克${shan}山）：只提醒`);
        // Q07：竖造坐山逢年家五黄、暗建降一等；安葬只提醒
        const yy = f.yearZhi === ZHI[(y - 4) % 12] ? y : y - 1;
        const zs = STAR.indexOf(nianZibai(yy).star);
        const wh = GONG[shan] === wuhuangGong(yy) ? '五黄' : zs !== 4 && GONG[shan] === BENGONG[zs] ? '暗建' : '';
        if (wh) (event === 'xiuzao' ? r.minor : r.notes).push(`年家${wh}到坐山（${shan}山，${GONG[shan]}宫）${event === 'xiuzao' ? '' : '：安葬只提醒'}`);
        // Q08：日家三煞到坐山降一等
        const rs = YUE_SANSHA[Object.keys(YUE_SANSHA).find((k) => k.includes(f.zhi))!];
        if (rs.includes(sz)) r.minor.push(`日家三煞到坐山（${f.zhi}日三煞在${rs}）`);
        // Q34：消灭日尤忌干支、八山官鬼、吊替八煞归宫（日柱）——同一天几条只降一等
        const q34 = [xm && NAJIA[xm[3]].includes(shan) && f.ganzhi === XIAOMIE_YOU[XIAOMIE.indexOf(xm)] && '消灭日尤忌',
          BASHA[GONG[shan]].includes(f.ganzhi) && '八山官鬼', BASHA[GONG[shan]].includes(daoShan(f.ganzhi, shan)) && '吊替八煞归宫',
          TXDY[shanWx(shan)].match(/../g)!.includes(f.ganzhi) && '天星地曜'].filter(Boolean);
        if (q34.length) r.minor.push(`坐山忌日（${q34.join('、')}，${f.ganzhi}日）`);
        // Q34：月柱逢八煞只提醒
        if (BASHA[GONG[shan]].includes(f.monthGanzhi) || BASHA[GONG[shan]].includes(daoShan(f.monthGanzhi, shan))) r.notes.push(`坐山忌月（${f.monthGanzhi}月逢坐山八煞）：只提醒`);
        // Q09、Q11、Q12、Q19、Q70：只提醒
        const tip = [WUJI[f.yearGan].includes(sz) && '戊己杀', event === 'xiuzao' && xiaoerGong(f) === GONG[shan] && '小儿杀',
          (guaOf(YINFU[f.monthGanzhi[0]]).includes(shan) || guaOf(YINFU[f.gan]).includes(shan)) && '正阴符（月、日）',
          MAQIAN[f.yearZhi] === SHAN24[(SHAN24.indexOf(shan) + 12) % 24] && '马前六害占向', !!LIGUANG[shan] && [f.yearZhi, f.monthZhi, f.zhi].some((z) => LIGUANG[shan].includes(z)) && '李广箭',
          // 1.32.0（D-0028 Q54、Q74 第 2 条、Q76、Q77 补落）：只提醒
          ...tip28(shan, f, yy, event === 'xiuzao' ? zhu.gz : undefined)].filter(Boolean) as string[]; // 本命座讲宅长，竖造才看
        // 1.33.0（D-0030 第 2 条，R-YXJ-1W0-002）：《铅弹子》分三层——本命座日柱降一等；金神七煞、病符、本命座年月柱同级排后；其余照旧只提醒
        const LATE = /^(金神七煞|病符|本命座)/;
        const bmz = tip.find((t) => t.startsWith('本命座'));
        if (bmz?.includes('日')) r.minor.push(`本命座（${f.ganzhi}日吊到坐${shan}山的正是宅长本命${zhu.gz}，《地理正义铅弹子砂水要诀》说大忌）`);
        const late = tip.filter((t) => LATE.test(t) && !(t.startsWith('本命座') && t.includes('日')));
        rk -= late.length;
        const rest = tip.filter((t) => !LATE.test(t));
        if (rest.length) r.notes.push(`坐山另有${rest.join('、')}：只提醒`);
        if (late.length) r.notes.push(`坐山另有${late.join('、')}（《地理正义铅弹子砂水要诀》）：同等的日子排在后面，等级不变`);
        // 1.33.0（D-0030 第 2 条，R-YXJ-1W0-003）：紫白年、月星到坐山的生旺退死煞（《铅弹子》书页 440–458）——生旺排前、煞退排后、死气不论；
        // 「年白利，不如月白利」（书页 444）：本月星有生旺或煞退的以本月为准，没有才看今年。年家五黄、暗建上面已管（竖造降一等、安葬只提醒，这里安葬排后）
        const g = GONG[shan];
        const zbOf = (c: number, year: boolean): [number, string] => {
          const s = starAt(c, g);
          // 年家五黄、暗建：竖造上面已降一等，这里不再排后；安葬只提醒的，排后
          if (s === 5) return [year && event === 'xiuzao' ? 0 : -1, '五黄'];
          if (c !== 5 && g === BENGONG[c - 1]) return [year && event === 'xiuzao' ? 0 : -1, '暗建煞'];
          const q = starRel(s, g);
          return [q === '生' || q === '旺' ? 1 : q === '退' || q === '煞' ? -1 : 0, `${STAR[s - 1]}${q}气`];
        };
        const [yv, ys] = zbOf(zs + 1, true);
        const mc = Number(STAR.indexOf(yueZibai(f.yearZhi, f.monthNo)) + 1);
        const [mv, ms] = zbOf(mc, false);
        const zv = mv !== 0 ? mv : yv;
        rk += zv;
        if (zv !== 0) r.notes.push(`紫白到坐山（${g}宫）：${mv !== 0 ? `本月${ms}` : `本月平平，年紫白${ys}`}。《地理正义铅弹子砂水要诀》说生旺方最吉、煞退方凶，「年白利，不如月白利」：同等的日子排在${zv > 0 ? '前面' : '后面'}，等级不变`);
        // Q77 C24：坐山所喜干支（《地理正义铅弹子砂水要诀》）；1.33.0（D-0030）起同级排前，不改等级
        // 全面检查 2026-12-15：书题「此与六十吊宫喜忌图相为表里」——看日柱入中、吊到坐山的干支是不是本山所喜（原比日柱本身，口径不对）
        // 1.35.0：真禄之外加真马、真贵人，今年、本月都看，到坐山、到向都算（只算一次，同级排前）
        const zd = event === 'xiuzao' && zhu.gz ? zhenDao(shan, f, zhu.gz) : [];
        if (zd.length) [rk] = [rk + 1, r.notes.push(`真禄马贵人到山向：${zhu.gz}年生的事主，${zd.join('；')}。《协纪辨方书》说本命真禄马贵人到山向，造葬大吉；同等的日子排在前面，等级不变`)];
        const xi = daoShan(f.ganzhi, shan);
        if (XIGAN[shan]?.match(/../g)!.includes(xi)) [rk] = [rk + 1, r.notes.push(`坐山所喜：${f.ganzhi}日吊到坐${shan}山的是${xi}，是本山所喜的干支（《地理正义铅弹子砂水要诀》）；同等的日子排在前面，等级不变`)];
      }
      const before = r.good.length;
      // 山向喜三合，六合轻（同上）
      if (sanhe(sz, f.zhi)) [w] = [w + 2, r.good.push(`当日${f.zhi}日与房子坐向（${shan}山）三合`)];
      else if (LIUHE[sz] === f.zhi) [w] = [w + 1, r.good.push(`当日${f.zhi}日与房子坐向（${shan}山）六合`)];
      else if (sz === f.zhi) [w] = [w + 1, r.good.push(`当日${f.zhi}日与房子坐向（${shan}山）同气`)];
      r.shanGood = r.good.length > before;
    } else {
      // 搬家、安床、安灶：坐山的年家忌只提醒（1.19.0，D-0016）。《协纪》查日例：搬家同时要修造才看年表；要装修的另挑动土装修。
      r.notes.push(...nian.filter((x) => /^(岁破|坐三煞)/.test(x)).map((x) => `不动工只提醒：房子坐向（${shan}山）今年逢${x}`));
      // 第十二轮回归 j2 新发现 6：四维山兼向一侧落三煞，同正山逢三煞一样只提醒（D-0025 第 3 点）
      if (SIWEI_JIAN[shan]) {
        const sanSha = KS[f.yearGanzhi].三煞;
        const jian = zhu.jian && SIWEI_JIAN[shan].includes(zhu.jian) ? zhu.jian : '';
        for (const j of (jian ? [jian] : SIWEI_JIAN[shan]).filter((x) => sanSha.includes(x[1])))
          r.notes.push(`不动工只提醒：房子坐向（${shan}山）今年逢兼向三煞（${jian ? `${j}：${j[1]}一侧落在今年三煞${sanSha}` : `坐${shan}山若${j.slice(0, 2)}，${j[1]}一侧落在今年三煞${sanSha}，要动工的请师傅定兼向`}）`);
      }
      // 搬家当天冲房子坐向：只提醒，不降等（1.25.0，D-0021 第 11 点）
      if (event === 'banjia' && chong(f.zhi, sz)) r.notes.push(`只提醒：当日${f.zhi}日冲房子坐向（${shan}山）`);
      // 年家紫白按立春换年：立春前仍算上一年
      const gong = wuhuangGong(f.yearZhi === ZHI[(y - 4) % 12] ? y : y - 1);
      if (GONG[shan] === gong) r.notes.push(`不动工只提醒：今年五黄飞到房子坐向（${shan}山，${gong}宫）`);
    }
  }
  r.score = w + rk - 2 * r.minor.length - 10 * r.veto.length;
  if (rk) r.rank = rk;
  // 1.31.0（D-0027 第 5 条）：安床填了女主人生年的，接六十女逐日判语（同婚嫁，只提醒）
  // 第八轮 R13-3（z10）：六十女讲的是女命婚嫁（夫星、反目、天嗣……），一个人（女）安床不看
  // D-0036 第 3 条：一个人按「我家」那一套是不是单身认（zhu.one），不再拿 gz 等于 nv 认——夫妻同年同干支的仍是两个人，照看六十女
  if (event === 'anchuang' && zhu.nv && gzOk(zhu.nv) && !zhu.one) r.notes.push(...nvNotes(f, zhu.nv));
  return r;
}

export interface XzHour { zhi: string; gz: string; ok: boolean; why: string[]; /** 只提醒、不改等级的 */ tip?: string[] }

/** 九宫吊替（《铅弹子》）：与典籍工具「房子坐向配日子」共用一处实现。 */
export { daoShan };
const shengWo = (x: string) => Object.keys(SHENG).find((k) => SHENG[k] === x)!;
const WUSHU = ['甲', '丙', '戊', '庚', '壬']; // 五鼠遁：甲己日甲子时……

/**
 * 十二时辰与你家相关的项（Y7：只定时辰，不改日子等级）；只给 server/shichen.ts 合进时辰盘用。
 * 排除：时支冲本命、冲坐向。时冲月建、冲太岁（D-0012 W4）1.18.0 起改为通用项，由时辰盘统一算（D-0014 H3）；时破、时刑、五不遇等也以时辰盘为准。
 * 加分：时支与本命、坐山六合三合；时上本命禄、贵——协纪用时法、宗镜 ¶5351、¶5375（只作吉时，不写制煞）。
 * 合解冲——《铅弹子》卷二「贪合忘冲」（书页 103）、卷七以时合解（417）；天克地冲不能用时辰化解。
 * 通关——对坐山：日柱到山干支克山时，取到山干支为通关五行的时辰（《铅弹子》书页 375「木到坤艮吊火化之，水到离吊木，金到震巽吊水」）；
 *   日柱到山干支泄山时，取到山干支生山或比山的时辰（书页 377「化财化印化比」）。对事主命据《滴天髓》通关之理类推（p036、p119）。
 */
export function xzHours(f: DayFacts, zhu: Zhu, event: EventId): XzHour[] {
  const ming = NV_MING.has(event) ? zhu.nv || zhu.gz : zhu.gz;
  // 1.23.0（C-10，D-0020）：命重的事另一方也看——时辰冲妻子（安床、安灶冲丈夫）的最多算凶，同日子那一层（D-0019 第 3 条）
  const other = classOf(event, zhu) === '命重' && event !== 'jiaqu' ? (NV_MING.has(event) && zhu.nv ? zhu.gz : zhu.nv) : undefined;
  const sz = zhu.shan ? SHAN_ZHI[zhu.shan] : undefined;
  // 坐山宫五行与日柱到山干支（《铅弹子》九宫吊替）
  const gong = zhu.shan ? GONG[zhu.shan] : undefined;
  const gwx = gong ? GONG_WX[gong] : undefined;
  const riDao = zhu.shan ? daoShan(f.ganzhi, zhu.shan) : undefined;
  const riDaoWx = riDao ? WX_GAN[riDao[0]] : undefined; // 取到山干支的天干五行（书例皆干支同气，如「木（甲寅乙卯）」）
  const keShan = !!gwx && KE[riDaoWx!] === gwx; // 到山干支克山
  const xieShan = !!gwx && SHENG[gwx] === riDaoWx; // 山生到山干支，泄山
  const start = GAN.indexOf(WUSHU[GAN.indexOf(f.gan) % 5]);
  // 1.42.0（R-YXJ-2F0-001）：过世的人的生年忌的时辰（《剋择讲义》仙命表栏注，书页 562–566）。真三杀「日或时，大凶勿用」：安葬最多算凶，其他丧事只提醒；
  // 官符时「仅忌时」，书说可化；回头贡杀「三字全凶勿用」照日子那层只提醒。寸土无光、冷地空亡「仅忌日」，入地空亡《永吉》「专忌日」、《象吉》「只论葬日」：不看时辰
  const xm = zhu.wang && classOf(event, zhu) === '葬事' ? xianming(zhu.wang) : undefined;
  return [...ZHI].map((hz, i) => {
    const hg = GAN[(start + i) % 10];
    const why: string[] = [];
    const tip: string[] = [];
    let ok = true;
    if (xm?.真三杀 === hg + hz) {
      if (event === 'anzang') [ok] = [false, why.push('时柱犯真三杀：过世的人的生年忌这个时辰（《剋择讲义》）')];
      else tip.push('时柱犯真三杀：过世的人的生年忌这个时辰（《剋择讲义》；这件事只提醒）');
    }
    if (event === 'anzang' && xm?.官符时 === hg + hz) tip.push('官符时：过世的人的生年忌这个时辰（《剋择讲义》：逢太阳、天赦、解神或贵人可化；只提醒）');
    if (event === 'anzang' && xm?.回头贡杀) {
      const zs = [f.yearZhi, f.monthZhi, f.zhi], g = [...xm.回头贡杀];
      if (g.includes(hz) && !g.every((z) => zs.includes(z)) && g.every((z) => z === hz || zs.includes(z))) tip.push(`回头贡杀：用这个时辰，年月日时就凑齐${g.join('、')}三字（《剋择讲义》说三字全勿用；只提醒）`);
    }
    // 时破、五不遇、时冲月建太岁等通用吉凶由时辰盘（server/shichen.ts）统一算，这里只看与你家相关的
    if (ming && gzOk(ming)) {
      const [mg, mz] = [ming[0], ming[1]];
      const tkdc = chong(f.zhi, mz) && ganKe(f.gan, mg);
      if (chong(hz, mz)) [ok] = [false, why.push(`时支${hz}冲本命${mz}`)];
      if (LIUHE[mz] === hz) why.push(tkdc ? `${hz}时与本命${mz}六合（但这天天克地冲，时辰化解不了）` : chong(f.zhi, mz) ? `合解冲：日支冲本命${mz}，${hz}时与本命六合` : `${hz}时与本命${mz}六合`);
      else if (sanhe(mz, hz)) why.push(`${hz}时与本命${mz}三合`);
      if (LU[mg] === hz) why.push(`本命禄到时（${mg}禄在${hz}）`);
      if (GUI[mg].includes(hz)) why.push(`本命贵人到时（${mg}贵人在${hz}）`); // 写明是谁的生年，页面才能说是谁（第四轮 C-09）
      if (KE[WX_GAN[f.gan]] === WX_GAN[mg]) {
        const tong = SHENG[WX_GAN[f.gan]]; // 克者所生、又生被克者
        if (SHENG[tong] === WX_GAN[mg] && WX_GAN[hg] === tong) why.push(`通关：日干${f.gan}克本命${mg}，${hg}时属${tong}，化克为生`);
      }
    }
    if (other && gzOk(other) && chong(hz, other[1]) && !(ming && gzOk(ming) && ming[1] === other[1])) [ok] = [false, why.push(`时支${hz}冲本命${other[1]}`)];
    if (sz) {
      const hDao = daoShan(hg + hz, zhu.shan!);
      const hDaoWx = WX_GAN[hDao[0]];
      if (keShan && hDaoWx === SHENG[riDaoWx!])
        why.push(`通关：日柱吊到${zhu.shan}山（${gong}宫${gwx}）的是${riDao}（${riDaoWx}克${gwx}），${hz}时吊到的是${hDao}（${hDaoWx}），${riDaoWx}生${hDaoWx}、${hDaoWx}生${gwx}，化克为生`);
      if (xieShan && (hDaoWx === shengWo(gwx!) || hDaoWx === gwx))
        why.push(`化泄：日柱吊到${zhu.shan}山的${riDao}（${riDaoWx}）泄${gwx}，${hz}时吊到的${hDao}（${hDaoWx}）${hDaoWx === gwx ? '比助' : '生扶'}坐向`);
      if (chong(hz, sz)) [ok] = [false, why.push(`${hz}时冲房子坐向`)];
      if (LIUHE[sz] === hz) why.push(chong(f.zhi, sz) ? `合解冲：当日冲房子坐向，${hz}时与坐向六合` : `${hz}时与房子坐向六合`);
      else if (sanhe(sz, hz)) why.push(`${hz}时与房子坐向三合`);
    }
    return { zhi: hz, gz: hg + hz, ok, why, ...(tip.length ? { tip } : {}) };
  });
}

/** 供逐格对照测试（tests/xiangzhu-check.test.ts）。 */
export { LU as LU_TABLE, REN as REN_TABLE, GUI as GUI_TABLE, SISHA as SISHA_TABLE, XIAOMIE as XIAOMIE_TABLE };

/** 天罡四杀的时辰（D-0025 第 12 点）：安葬填了过世的人与坟的坐向、坐向在那四山的，杀支时辰判凶（日子另在 xiangzhuOf 判）。 */
export function tiangangHour(event: EventId, zhu: Zhu | undefined, h: string): string | null {
  if (event !== 'anzang' || !zhu?.wang || !zhu.fen || !gzOk(zhu.wang)) return null;
  const sha = SISHA[zhu.wang[1]];
  return SISHA_SHAN[sha].includes(zhu.fen) && h === sha ? `天罡四杀时（${zhu.wang[1]}年生的过世的人杀在${sha}，坟坐${zhu.fen}山忌这个时辰）` : null;
}
