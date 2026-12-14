/**
 * B091 规则候选影响天数（S7，只读）：调用现行判定（server/yuxiaji.ts judge、server/duizhao.ts、server/zonghe.ts zongheOf），
 * 对《铅弹子》各条候选，统计 2025-01-01 至 2028-12-31（1461 天）每个坐山（24 山）触发的「山×日」数，以及其中现行综合等级
 * 在「平」以上（上吉、次吉、平）——即若照本书改成「不选」会变的——有多少。
 *
 * 用法（在 apps/huangli 下）：npx vite-node ../../docs/sources/scripts/B091-地理铅弹子/yingxiang.ts > 输出
 * 不改任何文件；只读 server 判定函数。估算口径与局限写在 docs/rules/candidates/B091-buqi.md。
 * 2026-12-14 补：C03s、C06w、C12c–C12i、C16、C24 与母仓、天德合现行对照；表加「现行凶以下」一栏（吉项用）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { dayFacts, judge, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';
import ZM from '../../data/B091-p196-p232-zaoming.json';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
const SHAN = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
const SZ: Record<string, string> = Object.fromEntries(SHAN.map((s, i) => [s, ZHI.includes(s) ? s : SHAN[i + 1]]));
const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
const BASHA: Record<string, string[]> = { 坎: ['戊辰', '戊戌'], 坤: ['乙卯'], 震: ['庚申'], 巽: ['辛酉'], 乾: ['壬午'], 兑: ['丁巳'], 艮: ['丙寅'], 离: ['己亥'] };
const XIAOMIE: [number, number, string, string, string][] = [[3, 7, '庚', '坤', '庚子'], [8, 12, '丁', '震', '丁卯'], [13, 17, '甲', '兑', '甲辰'], [18, 22, '辛', '乾', '辛丑'], [23, 27, '丙', '巽', '丙午'], [28, 2, '乙', '艮', '乙卯']];
const inSeg = (d: number, a: number, b: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
const daoShan = (p: string, shan: string) => JIAZI[(JIAZI.indexOf(p) + FEI.indexOf(GONG[shan])) % 60];
const SANSHA: Record<string, string> = { 寅午戌: '亥子丑', 申子辰: '巳午未', 亥卯未: '申酉戌', 巳酉丑: '寅卯辰' };
const sanshaOf = (z: string) => SANSHA[Object.keys(SANSHA).find((k) => k.includes(z))!];
const XING: Record<string, string> = { 子: '卯', 卯: '子', 寅: '巳申', 巳: '申寅', 申: '寅巳', 丑: '戌未', 戌: '未丑', 未: '丑戌', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };
const HAI: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
const PO: Record<string, string> = { 子: '酉', 酉: '子', 卯: '午', 午: '卯', 丑: '辰', 辰: '丑', 戌: '未', 未: '戌', 寅: '亥', 亥: '寅', 巳: '申', 申: '巳' };
const STAR_GONG = (star: number) => Object.fromEntries(FEI.map((g, k) => [g, ((star - 1 + k) % 9) + 1])); // 中宫星 star 顺飞
/** 年家紫白中宫星（下元七赤起甲子逆行，以立春换年，同 yuxiaji.ts nianZibai）；shortcut: 只列 2024–2029，统计区间外要补。 */
const WUSHI_STAR: Record<string, number> = { 甲辰: 3, 乙巳: 2, 丙午: 1, 丁未: 9, 戊申: 8, 己酉: 7 };
// 卷七《紫白》：值年星飞到坐山宫，星生宫（生）、星比宫（旺）吉，宫生星（退）、星克宫（煞）凶，宫克星（死）可用；五黄所到即太岁一星，各山皆忌；值年星本宫为暗建煞
const STAR_WX = ['', '水', '土', '木', '木', '土', '金', '金', '土', '火'];
const GONG_WX: Record<string, string> = { 乾: '金', 兑: '金', 艮: '土', 坤: '土', 离: '火', 坎: '水', 震: '木', 巽: '木' };
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const BENGONG: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
function zibaiOf(yg: string, shan: string): string {
  const c = WUSHI_STAR[yg];
  const g = GONG[shan];
  const s = STAR_GONG(c)[g];
  if (s === 5) return '五黄';
  if (BENGONG[c] === g) return '暗建';
  const sw = STAR_WX[s], gw = GONG_WX[g];
  return sw === gw ? '旺' : SHENG[sw] === gw ? '生' : SHENG[gw] === sw ? '退' : KE[sw] === gw ? '煞' : '死';
}
// 卷七金神七煞：五虎遁本年庚辛所临之支（书页 435；戊癸年按推法作申酉）
const WUHU: Record<string, string> = { 甲: '丙', 己: '丙', 乙: '戊', 庚: '戊', 丙: '庚', 辛: '庚', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲' };
const jinshen = (yg: string) => [...ZHI].filter((z) => '庚辛'.includes(GAN[(GAN.indexOf(WUHU[yg]) + ((ZHI.indexOf(z) - 2 + 12) % 12)) % 10])).join('');
// 卷七天德合（书页 433）：二、五、八、十一月作甲、癸、甲、癸（协纪月表这四个月不列）
const TDH_BOOK: Record<number, string> = { 2: '甲', 5: '癸', 8: '甲', 11: '癸' };
// 卷七母仓（书页 434）：春亥子、夏寅卯、秋辰戌丑未、冬申酉（按节气月；土王用事巳午不计）
const MUCANG = (m: number) => (m <= 3 ? '亥子' : m <= 6 ? '寅卯' : m <= 9 ? '辰戌丑未' : '申酉');


// ---- 2026-12-14 补算（S7 逐条）：卷六、卷七其余可编程各条
/** 卷七《二十四山所喜干支》（书页 397–414）：所喜干支（不含注「忌」者），日柱吊到坐山即「喜」。 */
const XIGAN: Record<string, Set<string>> = Object.fromEntries(
  (ZM as any).xigan_24shan.mountains.map((m: any) => [m.shan, new Set(Object.values(m.categories).flat().filter((x: any) => !String(x).includes('忌')).map((x: any) => String(x).slice(0, 2)))]),
);
/** 天乙贵人（本书卷六注例「甲戊庚牛羊」一派，同 xiangzhu.ts GUI）。 */
const GUI: Record<string, string> = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '午寅' };
/** 卷二、卷七飞天官符＝太岁三合临官（书页 93、436）。 */
const GUANFU: Record<string, string> = { 申: '亥', 子: '亥', 辰: '亥', 寅: '巳', 午: '巳', 戌: '巳', 亥: '寅', 卯: '寅', 未: '寅', 巳: '申', 酉: '申', 丑: '申' };
/** 卷五飞吊还家（书页 362–363）：到山干为本宫纳甲之干（离壬己、坎癸戊两说并取）。 */
const NAJIA_GAN: Record<string, string> = { 乾: '甲壬', 坤: '乙癸', 艮: '丙', 巽: '辛', 震: '庚', 兑: '丁', 离: '壬己', 坎: '癸戊' };
const GONG_ZHI: Record<string, string> = { 乾: '戌亥', 坤: '未申', 艮: '丑寅', 巽: '辰巳', 震: '卯', 兑: '酉', 离: '午', 坎: '子' };
const MING12 = ['甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥'];

type Tier = string;
const GOOD = new Set(['上吉', '次吉', '平']);
const EVENTS: EventId[] = ['xiuzao', 'anzang'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));

interface Stat { hit: number; good: number; bad: number }
const S: Record<string, Record<string, Stat>> = {};
const add = (rule: string, ev: string, good: boolean) => {
  const r = (S[rule] ??= {});
  const s = (r[ev] ??= { hit: 0, good: 0, bad: 0 });
  s.hit++;
  if (good) s.good++;
  else s.bad++;
};
const plain: Record<string, number> = {};
const count = (k: string) => (plain[k] = (plain[k] ?? 0) + 1);

for (const date of days) {
  const f: DayFacts = dayFacts(date);
  // 不分山的计数
  if (MUCANG(f.monthNo).includes(f.zhi)) count('母仓日（本书说用为日主是本月泄气日；现行列大德）');
  if (TDH_BOOK[f.monthNo] === f.gan) count('本书天德合（二五八十一月甲癸甲癸）');
  {
    const xj0 = duizhaoOf(date, 'xiuzao', f).books.find((b) => b.id === 'xieji')!;
    if (xj0.jishen.includes('母仓')) count('现行《协纪》逐日列母仓（综合评级作大德）');
    if (TDH_BOOK[f.monthNo] && xj0.jishen.includes('天德合')) count('现行二五八十一月《协纪》逐日列天德合');
    if (TDH_BOOK[f.monthNo] === f.gan && !xj0.jishen.includes('天德合')) count('本书天德合日而现行未列天德合');
  }
  for (const ev of EVENTS) {
    const j = judge(ev, date, undefined, f);
    const dz = duizhaoOf(date, ev, f);
    const tierOf = (shan: string): Tier => zongheOf(date, ev, j.level, f, dz, ev === 'anzang' ? { fen: shan } : { shan }).tier;
    const base = zongheOf(date, ev, j.level, f, dz).tier;
    // C13：重丧日现行在「凶」以下的天数（双棺归葬照本书可解，这些天可能升回）
    if (ev === 'anzang' && '甲乙戊丙丁己庚辛戊壬癸己'[f.monthNo - 1] === f.gan) add('C13 重丧日（双棺归葬无害；看「现行凶、大凶」一栏）', ev, GOOD.has(base));
    // C06：日支刑、害、破事主生年支（冲已在现行），12 生肖平均——不分山、不调判定，只计天数
    if (ev === 'xiuzao') for (const mz of ZHI) if (XING[mz].includes(f.zhi) || HAI[mz] === f.zhi || PO[mz] === f.zhi) count('C06 日支刑害破事主生年支（12 生肖合计，÷12 为每人）');
    // C06（安葬按过世的人）：日支刑、害、破亡命支，现行安葬（填过世的人）在「平」以上的——12 个生年各一，合计
    if (ev === 'anzang') for (const wang of MING12) {
      const mz = wang[1];
      if (!(XING[mz].includes(f.zhi) || HAI[mz] === f.zhi || PO[mz] === f.zhi)) continue;
      add('C06w 日支刑害破过世的人生年支（安葬填过世的人，12 生年合计）', ev, GOOD.has(zongheOf(date, ev, j.level, f, dz, { wang }).tier));
    }
    // C12i 本命座：日柱吊到坐山恰为宅长（事主）生年干支——60 生年 × 24 山合计，不调判定
    if (ev === 'xiuzao') for (const shan of SHAN) for (const m of JIAZI) if (daoShan(f.ganzhi, shan) === m) count('C12i 本命座（日柱吊到坐山＝事主生年干支；60 生年×24 山合计，÷1440 为每人每山）');
    for (const shan of SHAN) {
      const gong = GONG[shan];
      const hits: string[] = [];
      const xm = XIAOMIE.find(([a, b, g]) => inSeg(Math.abs(f.lunarDay), a, b) && g === f.gan);
      if (xm && NAJIA[xm[3]].includes(shan)) hits.push('C01 消灭日（日段内忌日干）');
      if (xm && NAJIA[xm[3]].includes(shan) && f.ganzhi === xm[4]) hits.push('C01b 消灭日「尤忌」干支');
      if (BASHA[gong].includes(f.ganzhi)) hits.push('C02 八山官鬼干支（日柱）');
      if (BASHA[gong].includes(f.monthGanzhi)) hits.push('C02m 八山官鬼干支（月柱）');
      for (const [p, nm] of [[f.yearGanzhi, '年'], [f.monthGanzhi, '月'], [f.ganzhi, '日']] as const) if (BASHA[gong].includes(daoShan(p, shan))) hits.push(`C20 九宫吊替八煞归宫（${nm}柱）`);
      const dd = daoShan(f.ganzhi, shan);
      const sz = SZ[shan];
      if (XING[sz].includes(dd[1]) || HAI[sz] === dd[1]) hits.push('C22 日柱到山干支刑害坐山');
      if (sanshaOf(f.zhi).includes(sz)) hits.push('C12a 日家三煞在坐山');
      const zb = zibaiOf(f.yearGanzhi, shan);
      if (zb === '五黄' || zb === '暗建') hits.push('C30 年紫白五黄、暗建到坐山');
      if (zb === '煞' || zb === '退') hits.push('C30b 年紫白煞气、退气到坐山');
      if (jinshen(f.yearGan).includes(sz)) hits.push('C12b 金神七煞（本年庚辛所临）在坐山');
      if (GUANFU[f.yearZhi] === sz) hits.push('C12c 飞天官符（太岁三合临官）在坐山');
      if (daoShan(f.yearGanzhi, shan) === f.monthGanzhi) hits.push('C12e 月建煞（太岁入中，月建吊到坐山）');
      if (daoShan(f.monthGanzhi, shan) === f.yearGanzhi) hits.push('C12e2 太岁煞（月建入中，太岁吊到坐山）');
      if (ZHI[(ZHI.indexOf(f.yearZhi) + 11) % 12] === sz) hits.push('C12f 病符（太岁后一位）在坐山');
      if (ZHI[(ZHI.indexOf(f.yearZhi) + 2) % 12] === sz) hits.push('C12g 丧门（太岁前二位）在坐山');
      if (dd[1] === sz) hits.push('C12h/C14 日柱吊到坐山之支为本山支（宅长煞、伏位）');
      if (NAJIA_GAN[gong].includes(dd[0]) && GONG_ZHI[gong].includes(dd[1])) hits.push('C16 日柱飞吊还家（到山干支为本宫纳甲还宫）〔吉〕');
      if (XIGAN[shan].has(dd)) hits.push('C24 日柱吊到坐山为本山所喜干支〔吉〕');
      if (GUI[shan]?.includes(f.zhi)) hits.push('C03s 坐山（干山）天乙贵人在日支〔吉〕');
      if (!hits.length) continue;
      const t = tierOf(shan);
      for (const h of hits) add(h, ev, GOOD.has(t));
    }
  }
}

const out: string[] = [];
out.push('# B091 候选影响天数（2025-01-01—2028-12-31，1461 天 × 24 山）');
out.push('');
out.push('忌项看「现行在平以上」（照本书改成降等或不选会变）；标〔吉〕的看「现行凶以下」（照本书升等可能变）。');
out.push('');
out.push('| 候选 | 事 | 触发「山×日」 | 其中现行在「平」以上 | 其中现行凶、大凶 | 平均每山每年（平以上） |');
out.push('|---|---|---|---|---|---|');
for (const [rule, evs] of Object.entries(S).sort()) for (const [ev, s] of Object.entries(evs)) out.push(`| ${rule} | ${ev} | ${s.hit} | ${s.good} | ${s.bad} | ${/^C1[3]|^C06w/.test(rule) ? '—（不分山）' : (s.good / 24 / 4).toFixed(1)} |`);
out.push('');
for (const [k, v] of Object.entries(plain)) out.push(`- ${k}：${v} 天`);
console.log(out.join('\n'));
