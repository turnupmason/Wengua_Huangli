/**
 * 推算「安灶方位」（2026-12-15）：按年份、房子坐山、女主人（主馈）生年，列《剋择讲义》作灶坐向、宅内十四方吉凶、主馈遁真食神与正冲日，
 * 《造命宗镜集》作灶食神禄日时与忌日；另列同书开厕、造仓库、安六畜吉方。只列书上的说法，安灶的日子由选日子评定。
 * 依据：《剋择讲义注解》下册第七期 docs/knowledge/fengshui/B050-q7-方位演卦斗首.md:15–36，数据 docs/sources/data/B050-q7-fangwei.json、B050-q7-jili.json（作灶）；
 * 《造命宗镜集》docs/knowledge/zeri/B089/07-¶9891-10767-卷十一杂用类.md:366–377（R11-17，¶10450–10479）。
 * 表照数据抄在下面；tests/anzao.test.ts 逐格对照 JSON。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 不做：作灶演卦（书中例子日干支、六神起法、青龙白虎前后对不上，盘点存疑 10）；穿井方表（书中没说表意）；碓磨（现代少用）；作灶逐月取土方。
 */
import { CHONG, JIAZI, dayGz } from './ganzhi';

/** 二十四山正五行（土随水）；与同书「安碓磨吉方」各山长生帝旺所据一致（测试核对）。 */
export const ZHENG_WX: Record<string, '木' | '火' | '土' | '金' | '水'> = Object.fromEntries(
  ([['壬子癸亥', '水'], ['甲卯乙寅巽', '木'], ['丙午丁巳', '火'], ['庚酉辛申乾', '金'], ['辰戌丑未艮坤', '土']] as const).flatMap(([s, w]) => [...s].map((c) => [c, w])),
);

/** 作灶方位吉凶（书页 495–496，正体五行、于中宫为主）：名 → [吉, 木山 火山 土山 金山 水山 各两山]。 */
const WX5 = '木火土金水';
export const ZAO_FANG: [string, boolean, string][] = [
  ['生位', true, '乾亥 艮寅 坤申 巽巳 坤申'], ['旺位', true, '甲卯 丙午 壬子 庚酉 壬子'], ['明堂', true, '戌乾 戌乾 戌乾 申庚 午丁'],
  ['天牢', false, '寅甲 未坤 午丁 酉辛 丑艮'], ['金匮', true, '子癸 寅甲 子癸 戌乾 寅甲'], ['天德', true, '巳丙 卯乙 丑艮 亥壬 酉辛'],
  ['玉堂', true, '丑艮 辰巽 寅甲 子癸 戌乾'], ['玄武', false, '卯乙 巳丙 卯乙 丑艮 亥壬'], ['青龙', true, '申庚 午丁 申庚 寅甲 辰巽'],
  ['天刑', false, '亥壬 亥壬 亥壬 卯乙 卯乙'], ['勾陈', false, '午丁 酉辛 巳丙 辰巽 申庚'], ['司命', true, '未坤 申庚 未坤 巳丙 子癸'],
  ['白虎', false, '辰巽 子癸 辰巽 午丁 未坤'], ['朱雀', false, '酉辛 丑艮 酉辛 未坤 巳丙'],
];
/** 吉方的断语（书页 496，只录吉的；凶的页面只说不宜）。 */
export const ZAO_GOOD: Record<string, string> = { 青龙: '多进益', 明堂: '多子孙', 金匮: '多积财', 天德: '多贵子', 玉堂: '多富贵', 司命: '多长寿' };

/** 主馈遁真食神与正冲（书页 485）；壬干原印甲寅／庚申，按本书推法当作甲辰／庚戌（两个都给）。 */
export const SHISHEN: Record<string, [string, string]> = { 甲: ['丙寅', '壬申'], 乙: ['丁亥', '癸巳'], 丙: ['戊戌', '甲辰'], 丁: ['己酉', '乙卯'], 戊: ['庚申', '丙寅'], 己: ['辛未', '丁丑'], 庚: ['壬午', '戊子'], 辛: ['癸巳', '己亥'], 壬: ['甲辰', '庚戌'], 癸: ['乙卯', '辛酉'] };
export const SHISHEN_REN_PRINTED: [string, string] = ['甲寅', '庚申'];
/** 《造命宗镜集》各干食神禄位（¶10454–10458；己、辛两格原文脱，整理时依推法补）。 */
export const SHISHEN_LU: Record<string, string> = { 甲: '巳', 乙: '午', 丙: '巳', 丁: '午', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
/** 两书都说作灶忌的五日（《剋择讲义》太微宫，书页 488；《造命宗镜集》¶10470）。 */
export const TAIWEI = ['戊戌', '己亥', '庚子', '辛丑', '壬寅'];

/**
 * 袁天罡穿井吉凶方断（书页 497）逐方原话：[方位, 原话, 书上说利]。没点到的方位不在表里；「甲庚丙壬透泉深」不论吉凶，另记。
 * 「穿井不宜兑方」放在「申酉先凶后吉」前面：酉两条都点到，引说得死的那条。
 */
export const JING_DUAN: [string, string, boolean?][] = [
  ['子', '子上出颠人'], ['丑', '丑上兄弟不亲'], ['寅卯辰巳', '寅卯辰巳方利', true], ['午戌', '午戌方不吉'], ['未亥', '未亥方大凶'],
  ['庚酉辛', '穿井不宜兑方'], ['申酉', '申酉先凶后吉'], ['乾', '乾宫应坏腿'],
];
export const JING_SHEN = '甲庚丙壬';
/**
 * 水井开在哪（D-0047）：同书两条——「宜开本宅生旺方」（书页 496）和袁天罡断——合看。
 * ok：生旺方里袁天罡断没说不好的（两说都合），li：其中袁天罡断也说利的；split：生旺方里被袁天罡断点到的 [山, 原话]；yuan：袁天罡断自己说利的方位。
 */
export function jingFang(shan: string): { ok: string[]; li: string[]; split: [string, string][]; yuan: string[] } {
  const col = WX5.indexOf(ZHENG_WX[shan]);
  const sw = [...ZAO_FANG[0][2].split(' ')[col], ...ZAO_FANG[1][2].split(' ')[col]];
  const of = (c: string) => JING_DUAN.find(([t]) => t.includes(c));
  return {
    ok: sw.filter((c) => !of(c) || of(c)![2]), li: sw.filter((c) => of(c)?.[2]),
    split: sw.filter((c) => of(c) && !of(c)![2]).map((c) => [c, of(c)![1]]), yuan: [...JING_DUAN.find(([, , g]) => g)![0]],
  };
}

/** 开厕吉方（书页 508，○ 去掉）。 */
const CE: Record<string, string> = { A: '乙辛丁癸辰戌丑未', B: '辰戌丑未', C: '甲庚丙壬', D: '甲庚丙壬乙辛丁癸' };
const CE_OF = (s: string) => ('壬寅甲巳丙申庚亥'.includes(s) ? 'A' : '子午卯酉'.includes(s) ? 'B' : '癸丑乙辰丁未辛戌'.includes(s) ? 'C' : 'D');
/** 造仓库吉方（书页 504）：坐山 → [干禄, 吉方]（○ 去掉）；地支和四维山没有干禄，吉方甲庚丙壬。 */
const CANG: Record<string, [string, string]> = {
  壬: ['亥', '甲庚壬'], 癸: ['子', '甲庚丙壬'], 甲: ['寅', '甲丙壬'], 乙: ['卯', '甲庚丙壬'], 丙: ['巳', '甲庚丙'], 丁: ['午', '甲庚丙壬'], 庚: ['申', '庚丙壬'], 辛: ['酉', '甲庚丙壬'],
};
/** 安六畜方（书页 511–512）：星 → 吉凶与所宜；两组坐山各十二方。 */
export const CHU_STAR: [string, string][] = [['刀兵', ''], ['刀砧', ''], ['紫气', '羊栈'], ['一德', '马棚'], ['虎豹', ''], ['狐狸', ''], ['贪狼', '鸡鸭'], ['太阳', '各种牲畜'], ['豹狼', ''], ['三台', '猪圈'], ['奇罗', '牛栏'], ['血刃', '']];
const CHU: [string, string][] = [
  ['丑丁艮未卯坤乙庚巳酉丙亥', '丙壬 子午 丁癸 丑未 艮坤 寅申 甲庚 卯酉 乙辛 辰戌 乾巽 巳亥'],
  ['子午癸申寅辛甲戌辰乾巽壬', '甲庚 卯酉 乙辛 辰戌 乾巽 巳亥 丙壬 子午 丁癸 丑未 坤艮 寅申'],
];

export interface Anzao {
  shan: string; wx: string; year: number; yearGz: string; yang: boolean;
  fang: { name: string; good: boolean; shans: string; say?: string }[];
  zhu?: { gz: string; dun: string; chong: string; lu: string; printed?: [string, string]; chongDays: string[]; printedDays?: string[]; zhiChong: string };
  ce: string; cang: [string, string]; chu: { star: string; good: boolean; use: string; shans: string }[];
}

/** 某年（公历 1–12 月）里日干支为 gz 的日子。 */
export function daysOf(year: number, gz: string): string[] {
  const out: string[] = [];
  const d = new Date(Date.UTC(year, 0, 1));
  const first = (JIAZI.indexOf(gz) - JIAZI.indexOf(dayGz(d.toISOString().slice(0, 10))) + 60) % 60;
  for (d.setUTCDate(1 + first); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 60)) out.push(d.toISOString().slice(0, 10));
  return out;
}

/** nvGz：女主人生年干支（按立春）；year：要安灶的公历年（立春后的干支年）。 */
export function anzao(shan: string, year: number, nvGz?: string): Anzao {
  const wx = ZHENG_WX[shan];
  if (!wx || shan.length !== 1) throw new Error(`坐山不对：${shan}`);
  const yearGz = JIAZI[(((year - 4) % 60) + 60) % 60];
  const col = WX5.indexOf(wx);
  const g = nvGz?.[0];
  const zhu = g && SHISHEN[g] ? {
    gz: nvGz!, dun: SHISHEN[g][0], chong: SHISHEN[g][1], lu: SHISHEN_LU[g], zhiChong: CHONG(nvGz![1]),
    chongDays: daysOf(year, SHISHEN[g][1]),
    ...(g === '壬' ? { printed: SHISHEN_REN_PRINTED, printedDays: daysOf(year, SHISHEN_REN_PRINTED[1]) } : {}),
  } : undefined;
  const ci = CHU.findIndex(([s]) => s.includes(shan));
  return {
    shan, wx, year, yearGz, yang: '子寅辰午申戌'.includes(yearGz[1]),
    fang: ZAO_FANG.map(([name, good, t]) => ({ name, good, shans: t.split(' ')[col], say: ZAO_GOOD[name] })),
    zhu,
    ce: CE[CE_OF(shan)],
    cang: CANG[shan] ?? ['', '甲庚丙壬'],
    chu: CHU[ci][1].split(' ').map((shans, i) => ({ star: CHU_STAR[i][0], good: !!CHU_STAR[i][1], use: CHU_STAR[i][1], shans })),
  };
}
