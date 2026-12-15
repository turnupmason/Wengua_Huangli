/**
 * B089《造命宗镜集》规则候选影响天数（S7，只读）：逐日调用现行判定（server/yuxiaji.ts judge、server/duizhao.ts duizhaoOf、
 * server/zonghe.ts zongheOf、server/shichen.ts shichenOf），对 candidates/B089.md 中能按日推的各条，统计 2025-01-01—2028-12-31（1461 天）
 * 触发的天数（坐山类为「山×日」，按人类为「生年×日」、婚嫁为「新娘生肖×日」，时辰类为「日×时」），以及其中现行综合等级在「平」以上
 * （照本书改成忌就会变的）与在「凶」以下（照本书改成不忌、宜就可能升的）各多少。
 *
 * 用法：python3 -X utf8 -P -E run_yingxiang.py > 输出.md（esbuild 打包后用 node 跑；不改任何文件）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { dayFacts, judge, EVENTS, nianZibai, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shichenOf, hourGan } from '../../../../apps/huangli/server/shichen';
import { daoShan } from '../../../../apps/huangli/src/domain/diaogong';
import { shanNianSha } from '../../../../apps/huangli/server/xiangzhu';
import type { EventId, Zhu, Couple } from '../../../../apps/huangli/src/domain/almanacShared';
import J12 from '../../data/B089-j12-shensha.json';
import J11 from '../../data/B089-j11-zayong.json';
import ZZ from '../../data/B089-p5311-5345-zaozang.json';
import QZ from '../../data/B089-卷六-起造吉凶日.json';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const WXG: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const WXZ: Record<string, string> = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const chong = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
const SHAN = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const SZ: Record<string, string> = Object.fromEntries(SHAN.map((s, i) => [s, ZHI.includes(s) ? s : SHAN[i + 1]]));
const XIANG: Record<string, string> = Object.fromEntries(SHAN.map((s, i) => [s, SHAN[(i + 12) % 24]]));
const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
const LUOSHU = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离']; // 洛书数→宫
const GOOD = new Set(['上吉', '次吉', '平']);
const yearNo = (ygz: string) => 1984 + ((JIAZI.indexOf(ygz) + 60) % 60) + (JIAZI.indexOf(ygz) < 36 ? 60 : 0); // 2020–2079
const S = (j: unknown) => j as any; // JSON 结构见 docs/sources/data 各文件

// ---------------------------------------------------------------- 当日现行等级（带缓存）
const dzCache = new Map<string, ReturnType<typeof duizhaoOf>>();
const tierCache = new Map<string, string>();
function tier(date: string, f: DayFacts, ev: EventId, zhu?: Zhu, couple?: Couple): string {
  const key = `${date}|${ev}|${JSON.stringify(zhu ?? {})}|${JSON.stringify(couple ?? {})}`;
  const hit = tierCache.get(key);
  if (hit) return hit;
  const dk = `${date}|${ev}`;
  let dz = dzCache.get(dk);
  if (!dz) dzCache.set(dk, (dz = duizhaoOf(date, ev, f)));
  const lv = judge(ev, date, couple, f).level;
  const t = zongheOf(date, ev, lv, f, dz, zhu, couple).tier;
  if (tierCache.size > 400000) tierCache.clear();
  tierCache.set(key, t);
  return t;
}

// ---------------------------------------------------------------- 统计
interface Stat { trig: number; good: number; bad: number; unit: string }
const ST: Record<string, Record<string, Stat>> = {};
const add = (rule: string, ev: string, t: string, unit = '日') => {
  const s = ((ST[rule] ??= {})[ev] ??= { trig: 0, good: 0, bad: 0, unit });
  s.trig++;
  if (GOOD.has(t)) s.good++;
  else s.bad++;
};
const plain: Record<string, number> = {};
const cnt = (k: string, n = 1) => (plain[k] = (plain[k] ?? 0) + n);

// ---------------------------------------------------------------- 本书各条起例
const MAIN: EventId[] = ['banjia', 'xiuzao', 'anzang', 'dongtu', 'kaiye', 'chuxing', 'shangren', 'anmen', 'anchuang'];
const BRIDES = [...ZHI];
const ZHISI: Record<string, string> = { 寅: '酉', 午: '酉', 戌: '酉', 亥: '午', 卯: '午', 未: '午', 申: '卯', 子: '卯', 辰: '卯', 巳: '子', 酉: '子', 丑: '子' }; // 致死（三合死地）
const HUANGWU = '巳酉丑申子辰亥卯未寅午戌'; // 荒芜一月一字（正月起）
const PANG = ['庚辛', '壬癸', '甲乙', '丙丁'];
const ZHENG = ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'];
const QIYAO = ['土', '日', '月', '火', '水', '木', '金']; // 万历己未（1619）土起逐年轮
const ANJIN: Record<string, string> = { 日: '巳', 月: '子未', 火: '寅酉', 水: '辰亥', 木: '午', 金: '丑申', 土: '卯戌' };
const FUDUAN: Record<string, string> = S(ZZ).伏斷日.data;
const BINGXIAO = S(QZ)['神煞月表（字串依正月→十二月）']['竖造日凶(¶5301–5309)'].冰消瓦陷 as string;
const DIZEI = S(QZ)['神煞月表（字串依正月→十二月）']['竖造日凶(¶5301–5309)'].地贼 as string;
const TIANZEI = S(QZ)['神煞月表（字串依正月→十二月）']['竖造日凶(¶5301–5309)'].天贼 as string;
const HUOXING: Record<string, string[]> = S(ZZ).火星.data;
const BAIHU = ['戊辰', '丁丑', '丙戌', '乙未', '甲辰', '癸丑', '壬戌'];
const CHANGGUI = ['丁未', '己未', '甲寅', '庚申', '癸丑', '乙卯'];
const DUSHUI = ['戊寅', '己卯', '丙子', '癸丑', '癸未', '戊子', '乙卯'];
const YOUSHEN: Record<string, string> = S(J11).dingju.游神歌.jianchu;
const BATIAN = S(J11).dingju.八天;
const BATIAN_XIONG = /凶|不利/;
const xiaoLiuRen = (f: DayFacts) => (Math.abs(f.lunarMonth) + f.lunarDay - 2) % 6; // 0 大安 1 留连 2 速喜 3 赤口 4 小吉 5 空亡
const sanDi = (f: DayFacts) => { // 三帝星：正四七十坎、二五八十一坤、三六九十二震起甲子，逐日顺行九宫
  const start = [1, 2, 3][(f.monthNo - 1) % 3];
  return LUOSHU[((start - 1 + JIAZI.indexOf(f.ganzhi)) % 9) + 1];
};
// 现行专项日表：有 list 的查表，只有 match 的（修造、穿井、搬家等）按当天 match 是否命中
const inEv = (id: EventId, f: ReturnType<typeof dayFacts>) => { const e = EVENTS.find((x) => x.id === id)!; return e.list ? e.list.has(f.ganzhi) : !!e.match?.(f); };
const SHANGREN_BOOK = new Set<string>(S(J11).yongshi.上官赴任.tongyong);
const XIETU_BOOK = new Set<string>((S(J11).yongshi.谢土.qujian as [string, string][]).flatMap(([a, b]) => { const i = JIAZI.indexOf(a), j = JIAZI.indexOf(b); return JIAZI.slice(i, j + 1); }));
const CHAIWU_BOOK = new Set<string>(S(ZZ).拆屋吉日.data);
const JIANZAO = new Set<string>(S(ZZ).監造吉日.data);
const RUZHAI_BOOK = new Set<string>(S(J11).yongshi.入宅归火.tongyong);
// 坐山类
const ZYF: Record<string, string[]> = S(J12).shensha[5].值; // 正阴符（卦）
const PYF: Record<string, string[]> = S(J12).shensha[6].值; // 傍阴符（山）
const GUA_SHAN: Record<string, string> = { 坎: '子', 离: '午', 震: '卯', 兑: '酉', 乾: '乾', 坤: '坤', 艮: '艮', 巽: '巽' };
const yinfu = (g: string, shan: string) => ZYF[g].map((x) => GUA_SHAN[x]).includes(shan);
const XJ_YINFU_NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
const WUJI: Record<string, string[]> = S(J12).shensha[9].值; // 戊己煞（支）
const LIGUANG: Record<string, string[]> = S(J12).shensha[13].值; // 李广箭按坐山
const FUTIAN: Record<string, string[]> = S(J12).shensha[14].值; // 浮天空亡
const FUBING: Record<string, string> = S(J12).shensha[19].值;
const DAHUO: Record<string, string> = S(J12).shensha[20].值;
const MAQIAN: Record<string, string> = S(J12).shensha[27].值;
const DAYUEJIAN_START = (yg: string) => ('甲庚丁癸'.includes(yg) ? 8 : '乙辛戊'.includes(yg) ? 5 : 2); // 本书按年干
const DAYUEJIAN_START_XJ = (yz: string) => ('子午卯酉'.includes(yz) ? 8 : '辰戌丑未'.includes(yz) ? 5 : 2); // 协纪按年支
const backFly = (start: number, m: number) => ((((start - 1 - (m - 1)) % 9) + 9) % 9) + 1;
const fwdFly = (start: number, m: number) => ((start - 1 + (m - 1)) % 9) + 1;
const STAR_AT = (center: number, gong: string) => { // 中宫星 center 顺飞，gong 宫的星数
  const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
  return ((center - 1 + FEI.indexOf(gong)) % 9) + 1;
};
const BENSHAN_JI: Record<string, number[]> = { 坎: [8], 离: [1], 震: [6, 7], 巽: [6, 7], 乾: [9], 兑: [9] };
const ZIBAI = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];

// ---------------------------------------------------------------- 逐日
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));

const SIXTY = JIAZI;
for (const date of days) {
  const f = dayFacts(date);
  const m = f.monthNo;
  const season = Math.floor((m - 1) / 3);
  const lr = xiaoLiuRen(f);
  const yangYear = GAN.indexOf(f.yearGan) % 2 === 0;
  const qiyao = QIYAO[(((yearNo(f.yearGanzhi) - 1619) % 7) + 7) % 7];
  const t = (ev: EventId) => tier(date, f, ev);
  const dayRule = (id: string, hit: boolean, evs: EventId[]) => { if (hit) for (const ev of evs) add(id, ev, t(ev)); };
  const brideRule = (id: string, hitOf: (bz: string) => boolean) => {
    for (const bz of BRIDES) if (hitOf(bz)) add(id, 'jiaqu', tier(date, f, 'jiaqu', undefined, { bride: bz }), '新娘生肖×日');
  };
  const brideAll = (id: string, hit: boolean) => brideRule(id, () => hit);

  // 用日法（卷六 ¶5015–5165）
  dayRule('R217 戊己日动土', '戊己'.includes(f.gan), ['dongtu', 'pingji']);
  const zhuan = [2, 5, 8, 11].includes(m) && f.zhi === f.monthZhi;
  dayRule('R338 转杀（仲月建日）只忌动土', zhuan, ['dongtu']);
  dayRule('R338 转杀（仲月建日）不忌造葬', zhuan, ['xiuzao', 'anzang']);
  dayRule('R340a 致死（三合死地）', ZHISI[f.monthZhi] === f.zhi, ['xiuzao', 'anzang', 'kaiye']);
  const pang = PANG[season].includes(f.gan) && !ZHENG[season].includes(f.ganzhi);
  dayRule('R340b 傍四废（非正四废）', pang, ['xiuzao', 'anzang', 'banjia', 'kaiye']);
  brideAll('R340b 傍四废（非正四废）', pang);
  const hw = HUANGWU[m - 1] === f.zhi;
  dayRule('R340c 荒芜（一月一字）', hw, ['xiuzao', 'anzang', 'banjia', 'kaiye']);
  dayRule('R340d 冲岁日（日支冲太岁）', chong(f.zhi, f.yearZhi), MAIN);
  dayRule('R329 月柱冲太岁（四柱冲动太岁）', chong(f.monthZhi, f.yearZhi), ['xiuzao', 'anzang', 'banjia', 'kaiye']);
  brideAll('R329 月柱冲太岁（四柱冲动太岁）', chong(f.monthZhi, f.yearZhi));
  for (const [id, hit] of [['R341a 小六壬赤口', lr === 3], ['R341b 小六壬空亡', lr === 5], ['R341c 六轮兀日', yangYear ? lr === 4 || lr === 0 : lr === 1 || lr === 3]] as const) {
    dayRule(id, hit, ['ruxue', 'shangren', 'banjia']);
    brideAll(id, hit);
  }
  dayRule('R342 破日', f.jianchu === '破', MAIN);
  const wxM = WXZ[f.monthZhi], wxD = WXG[f.gan];
  const siqiu = KE[wxD] === wxM || KE[wxM] === wxD; // 本书：克令死、受克囚
  dayRule('R336a 日干死囚（克月令或受月令克）', siqiu, ['xiuzao', 'anzang']);
  dayRule('R336b 日干衰（日生月令）', SHENG[wxD] === wxM, ['xiuzao', 'anzang']);
  const anjin = ANJIN[qiyao].includes(f.zhi);
  dayRule('R343a 真暗金伏断（修造忌）', anjin, ['xiuzao', 'shangliang', 'dongtu']);
  dayRule('R343a 真暗金伏断（葬不忌）', anjin, ['anzang']);
  const sufd = FUDUAN[f.zhi] === f.xiu;
  dayRule('R343b 俗伏断（本书斥不足忌）', sufd, ['xiuzao', 'anzang', 'banjia']);
  brideAll('R343b 俗伏断（本书斥不足忌）', sufd);
  const p0 = (ZHI.indexOf(f.yearZhi) + Math.abs(f.lunarMonth) - 1) % 12; // 年支上起正月，本月之支为初一
  const pos = ZHI[(p0 + f.lunarDay - 1) % 12];
  dayRule('R344 冰消瓦解（年上起月、月上起日）', (pos === '子' && f.zhi === '午') || (pos === '午' && f.zhi === '子'), ['xiuzao', 'shangliang', 'banjia']);
  const hs1 = '酉酉酉酉巳巳巳巳丑丑丑丑'[m - 1] === f.zhi;
  const hs2 = '酉巳丑'[(m - 1) % 3] === f.zhi;
  dayRule('R345a 红沙（官历：正至四酉、五至八巳、九至十二丑）', hs1, ['banjia', 'chuxing', 'xiuzao']);
  brideAll('R345a 红沙（官历：正至四酉、五至八巳、九至十二丑）', hs1);
  dayRule('R345b 红沙（卷十一：孟酉仲巳季丑）', hs2, ['banjia', 'chuxing', 'xiuzao']);
  brideAll('R345b 红沙（卷十一：孟酉仲巳季丑）', hs2);
  dayRule('R10a 葬埋不用戌日', f.zhi === '戌', ['anzang']);
  dayRule('R10b 起造不用辰日', f.zhi === '辰', ['xiuzao']);
  const fa = KE[WXZ[f.zhi]] === WXG[f.gan];
  dayRule('R12-21 伐日（支克干）', fa, ['xiuzao', 'anzang', 'banjia', 'kaiye']);
  brideAll('R12-21 伐日（支克干）', fa);
  if (ZHI[(ZHI.indexOf(f.monthZhi) + 8) % 12] === f.zhi) cnt('R12-19 本书天喜日（正戌二亥……）天数');
  const sd = sanDi(f);
  if ('巽中艮'.includes(sd)) cnt('R349 三帝星（显曲传）日天数');
  if (sd === '坤' && !HUOXING[Object.keys(HUOXING).find((k) => k.includes(f.monthZhi))!].includes(f.ganzhi)) cnt('R349 三帝星遇坤而不在火星日表（应为 0）');

  // 竖造忌（¶5321–5329）
  const hx = HUOXING[Object.keys(HUOXING).find((k) => k.includes(f.monthZhi))!].includes(f.ganzhi);
  dayRule('R402 竖造忌·火星', hx, ['xiuzao', 'shuzhu']);
  dayRule('R402 竖造忌·伏断（俗伏断表）', sufd, ['xiuzao', 'shuzhu']);
  const bx = BINGXIAO[m - 1] === f.zhi;
  dayRule('R402 竖造忌·冰消瓦陷（月表）', bx, ['xiuzao', 'shuzhu', 'banjia']);
  dayRule('R402 竖造忌·天贼', TIANZEI[m - 1] === f.zhi, ['xiuzao', 'shuzhu']);
  dayRule('R402 竖造忌·地贼', DIZEI[m - 1] === f.zhi, ['xiuzao', 'shuzhu', 'banjia']);
  dayRule('R402 竖造忌·正四废', ZHENG[season].includes(f.ganzhi), ['xiuzao', 'shuzhu']);
  dayRule('R402 竖造忌·转杀（与月建同日）', zhuan, ['xiuzao', 'shuzhu']);
  dayRule('R402 竖造宜避·四离四绝', !!f.siLiJue, ['xiuzao', 'shuzhu']);
  dayRule('R403 监造二十二吉日（加分）', JIANZAO.has(f.ganzhi), ['xiuzao']);
  if (JIANZAO.has(f.ganzhi) && inEv('xiuzao', f)) cnt('R403 监造吉日也在现行修造专项日表的天数');
  dayRule('R404 筑墙宜伏断、闭日', sufd || f.jianchu === '闭', ['zhuqiang']);
  dayRule('R405 拆屋本书吉日而现行日表无', CHAIWU_BOOK.has(f.ganzhi) && !inEv('chaiwu', f), ['chaiwu']);
  dayRule('R405 拆屋现行日表有而本书无', !CHAIWU_BOOK.has(f.ganzhi) && inEv('chaiwu', f), ['chaiwu']);
  dayRule('R11-01 谢土本书区间有而现行日表无', XIETU_BOOK.has(f.ganzhi) && !inEv('xietu', f), ['xietu']);
  dayRule('R11-02 天聋：本书丙子', f.ganzhi === '丙子', ['zuoce']);
  dayRule('R11-02 天聋：现行甲子（本书无）', f.ganzhi === '甲子', ['zuoce']);
  dayRule('R11-04 游神（拜官封职忌建除）', YOUSHEN[String(m)] === f.jianchu, ['shangren', 'shoufeng']);
  // 八天（农历月：子午卯酉、辰戌丑未、寅申巳亥月；农历日起）
  const lmz = ZHI[(Math.abs(f.lunarMonth) + 1) % 12];
  const grp = '子午卯酉'.includes(lmz) ? '子午卯酉月' : '辰戌丑未'.includes(lmz) ? '辰戌丑未月' : '寅申巳亥月';
  const bt: string = BATIAN[grp].names[(f.lunarDay - 1) % BATIAN[grp].cycle];
  dayRule('R11-05 八天（出行凶名）', BATIAN_XIONG.test(bt), ['chuxing']);
  dayRule('R11-24 七不往（初七）', f.lunarDay === 7, ['chuxing']);
  dayRule('R10-09 上官：本书 27 日有而现行日表无', SHANGREN_BOOK.has(f.ganzhi) && !inEv('shangren', f), ['shangren']);
  dayRule('R10-09 上官：现行日表有而本书 27 日无', !SHANGREN_BOOK.has(f.ganzhi) && inEv('shangren', f), ['shangren']);
  dayRule('R11-15 大杀白虎入中宫（嫁娶入宅安门忌）', BAIHU.includes(f.ganzhi), ['banjia', 'anmen']);
  brideAll('R11-15 大杀白虎入中宫（嫁娶入宅安门忌）', BAIHU.includes(f.ganzhi));
  dayRule('R11-22 鸡栖狐狸煞（大月定、小月危）', f.lunarMonthDays === 30 ? f.jianchu === '定' : f.jianchu === '危', ['qinshe']);
  dayRule('R10-07 渡水忌日', DUSHUI.includes(f.ganzhi), ['xingchuan']);
  dayRule('R10-08 猖鬼日（百事不宜）', CHANGGUI.includes(f.ganzhi), MAIN);
  brideAll('R10-08 猖鬼日（百事不宜）', CHANGGUI.includes(f.ganzhi));
  dayRule('R11-21 通泉日（壬午、戊戌，宜穿井）', f.ganzhi === '壬午' || f.ganzhi === '戊戌', ['chuanjing']);
  if ((f.ganzhi === '壬午' || f.ganzhi === '戊戌') && inEv('chuanjing', f)) cnt('R11-21 通泉日也在现行穿井日表的天数');
  dayRule('R11-23 牛屋吉年（申子辰、亥卯未年）', '申子辰亥卯未'.includes(f.yearZhi), ['niulan']);
  dayRule('R11-16 入宅本书通用吉日而现行日表无', RUZHAI_BOOK.has(f.ganzhi) && !inEv('banjia', f), ['banjia']);

  // ---- 坐山类（24 山；修造看房子坐山，安葬看坟坐山）
  const ys = f.yearGan, mg = f.monthGanzhi[0];
  const djB = LUOSHU[backFly(DAYUEJIAN_START(ys), m)];
  const djX = LUOSHU[backFly(DAYUEJIAN_START_XJ(f.yearZhi), m)];
  const xe = LUOSHU[fwdFly('子寅辰午申戌'.includes(f.yearZhi) ? 5 : 9, m)];
  const center = ZIBAI.indexOf(nianZibai(yearNo(f.yearGanzhi)).star) + 1;
  for (const shan of SHAN) {
    const g = GONG[shan];
    const hits: string[] = [];
    if (yinfu(ys, shan)) hits.push('R12-03 正阴符·年（吉不能制）');
    if (yinfu(mg, shan)) hits.push('R12-03 正阴符·月');
    if (yinfu(f.gan, shan)) hits.push('R12-03 正阴符·日');
    if (PYF[ys].includes(shan)) hits.push('R12-03 傍阴符·年');
    const bookYin = yinfu(ys, shan) || PYF[ys].includes(shan);
    if (bookYin !== ZYF[ys].some((x) => XJ_YINFU_NAJIA[x].includes(shan))) hits.push('R12-03 本书正傍阴符与纳甲合算不一致（应为 0）');
    const curYin = shanNianSha(shan, date, f).some((x) => x.startsWith('阴府'));
    if (bookYin && !curYin) hits.push('R12-03 本书阴符有、现行阴府太岁无');
    if (!bookYin && curYin) hits.push('R12-03 现行阴府太岁有、本书阴符无');
    if (djB === g) hits.push('R12-06 大月建占山（本书按年干）');
    if (djX === g) hits.push('R12-06 大月建占山（协纪按年支）');
    if (djB === g && djX !== g) hits.push('R12-06 大月建占山：本书有、协纪无');
    if (xe === g) hits.push('R12-07 小儿杀占山');
    if (WUJI[ys].includes(SZ[shan])) hits.push('R12-13 戊己杀占山');
    if (LIGUANG[shan].length && [f.yearZhi, f.monthZhi, f.zhi].some((z) => LIGUANG[shan].includes(z))) hits.push('R12-23 李广箭（八干山，年月日支见刃）');
    if (FUTIAN[ys].includes(shan) || FUTIAN[ys].includes(XIANG[shan])) hits.push('R12-24 浮天空亡（山向并忌）');
    if (FUBING[f.yearZhi] === shan || DAHUO[f.yearZhi] === shan) hits.push('R209 伏兵、大祸占山');
    if (MAQIAN[f.yearZhi] === XIANG[shan]) hits.push('R210 马前六害占向');
    if (BENSHAN_JI[g]?.includes(STAR_AT(center, g))) hits.push('R317 八山忌本山星（年紫白）');
    const mdz = daoShan(f.monthGanzhi, shan);
    if (mdz[1] === SZ[shan] && !'乾坤艮巽'.includes(shan)) hits.push('R219 月建吊替本山支到山（宅长杀）');
    if (!hits.length) continue;
    for (const ev of ['xiuzao', 'anzang'] as EventId[]) {
      const tt = tier(date, f, ev, ev === 'anzang' ? { fen: shan } : { shan });
      for (const h of hits) if (!(h.startsWith('R12-07') && ev === 'anzang')) add(h, ev, tt, '山×日');
    }
  }

  // ---- 按人（60 生年；婚嫁 12 新娘生肖）
  for (const gz of SIXTY) {
    const [g0, z0] = [gz[0], gz[1]];
    const kgan = KE[WXG[f.gan]] === WXG[g0];
    if (chong(f.zhi, z0) && !kgan) add('R401 竖造傍冲（只支冲，本书不妨）', 'xiuzao', tier(date, f, 'xiuzao', { gz }), '生年×日');
    if (chong(f.zhi, z0) && kgan) add('R401 竖造正冲（天克地冲，本书大忌）', 'xiuzao', tier(date, f, 'xiuzao', { gz }), '生年×日');
    if (f.ganzhi === gz) {
      add('R401 竖造本命日（本书大忌）', 'xiuzao', tier(date, f, 'xiuzao', { gz }), '生年×日');
      add('R11-16 入宅家主本命日（本书忌）', 'banjia', tier(date, f, 'banjia', { gz }), '生年×日');
    }
    if (chong(f.zhi, z0)) add('R11-16 入宅家主冲日（本书忌）', 'banjia', tier(date, f, 'banjia', { gz }), '生年×日');
    if (chong(f.monthZhi, z0)) add('R212 月建冲命（本书次于太岁）', 'banjia', tier(date, f, 'banjia', { gz }), '生年×日');
    if (chong(f.yearZhi, z0)) add('R212 太岁冲命（本书最重）', 'banjia', tier(date, f, 'banjia', { gz }), '生年×日');
    if (chong(f.zhi, z0) && kgan) add('R11-25 上官忌本命天克地冲', 'shangren', tier(date, f, 'shangren', { gz }), '生年×日');
    if (chong(f.zhi, z0)) add('R406 安葬日支冲亡命（本书以不冲克为主）', 'anzang', tier(date, f, 'anzang', { wang: gz }), '亡命×日');
  }
  brideRule('R11-11 河上翁杀（新人）', (bz) => Object.entries(S(J11).dingju.河上翁杀.map as Record<string, string>).some(([k, v]) => k.includes(bz) && v.includes(f.zhi)));
  brideRule('R11-10 命嫌日（新人）', (bz) => (S(J11).dingju.命嫌日.map[bz] ?? '').includes(f.zhi));
  brideRule('R346 婚娶本命三合六合日（加分）', (bz) => { const L: Record<string, string> = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' }; return L[bz] === f.zhi || ['申子辰', '亥卯未', '寅午戌', '巳酉丑'].some((s) => s.includes(bz) && s.includes(f.zhi) && bz !== f.zhi); });
}

// ---- 时辰（不选事；《宗镜》为现行四家之一）
const HOUR_RULES: [string, (dg: string, dz: string, hg: string, hz: string, f: DayFacts) => boolean][] = [
  ['R421 损明时（时干克日干或时支克日支）', (dg, dz, hg, hz) => KE[WXG[hg]] === WXG[dg] || KE[WXZ[hz]] === WXZ[dz]],
  ['R422 时干入墓（乙庚日丁丑癸未丙戌、丙辛日己丑壬辰戊戌）', (dg, _dz, hg, hz) => ('乙庚'.includes(dg) && ['丁丑', '癸未', '丙戌'].includes(hg + hz)) || ('丙辛'.includes(dg) && ['己丑', '壬辰', '戊戌'].includes(hg + hz))],
  ['R407 时冲太岁（本书决不可用）', (_dg, _dz, _hg, hz, f) => chong(hz, f.yearZhi)],
  ['R407 时冲月建（本书决不可用）', (_dg, _dz, _hg, hz, f) => chong(hz, f.monthZhi)],
  ['R408 破时（时支冲日支）', (_dg, dz, _hg, hz) => chong(hz, dz)],
  ['R05-03 天辅时（逢凶化吉）', (dg, _dz, hg, hz) => ({ 甲: '己巳', 己: '己巳', 乙: '甲申', 庚: '甲申', 丙: '甲午', 辛: '甲午', 丁: '甲辰', 壬: '甲辰', 戊: '甲寅', 癸: '甲寅' } as Record<string, string>)[dg] === hg + hz],
];
for (const date of days) {
  const f = dayFacts(date);
  const sc = shichenOf(date);
  for (const h of sc.hours) {
    const i = ZHI.indexOf(h.zhi);
    if (i < 0) continue;
    const hg = hourGan(f.gan, i);
    for (const [id, fn] of HOUR_RULES) if (fn(f.gan, f.zhi, hg, h.zhi, f)) add(id, '（不选事）', h.verdict === '大吉' || h.verdict === '吉' || h.verdict === '次吉' || h.verdict === '平' ? '平' : '凶', '日×时');
  }
}

// ---------------------------------------------------------------- 输出
const out: string[] = [];
out.push('# B089 候选影响天数（2025-01-01—2028-12-31，1461 天；现行规则集 1.29.0）');
out.push('');
out.push('「平以上」＝现行综合等级上吉、次吉、平（照本书改为忌就会变）；「凶以下」＝现行凶、大凶（照本书改为不忌或宜才可能变）。坐山类按 24 山合计，按人类按 60 个生年合计，婚嫁按 12 个新娘生肖合计（新郎不填），时辰按「日×时」（时辰等第大吉、吉、次吉、平算「平以上」）。');
out.push('');
out.push('| 候选 | 事 | 单位 | 触发 | 其中平以上 | 其中凶以下 |');
out.push('|---|---|---|---|---|---|');
for (const [rule, evs] of Object.entries(ST)) for (const [ev, s] of Object.entries(evs)) out.push(`| ${rule} | ${ev} | ${s.unit} | ${s.trig} | ${s.good} | ${s.bad} |`);
out.push('');
for (const [k, v] of Object.entries(plain)) out.push(`- ${k}：${v}`);
console.log(out.join('\n'));
console.error(JSON.stringify({ ST, plain }));
