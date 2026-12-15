/**
 * B046《奇门遁甲统宗》S7：本书择日、择时条目对照现行判定，逐日实算影响（只读 apps/huangli，不改代码）。
 * 跑法（在 apps/huangli 下）：
 *   ./node_modules/.bin/esbuild ../../docs/sources/scripts/B046-B047-奇门/b046_s7.ts --bundle --platform=node --format=cjs --loader:.jsonl=text --outfile=<草稿>/b046s7.cjs && node <草稿>/b046s7.cjs
 * 范围：2025-01-01 至 2028-12-31（1461 天，与 CHANGES 对照表同口径）；日等级用 judgeAs + zongheOf，时辰用 shichenOf。
 * 输出 JSON（各条 Q46-xx 的计数），写进 docs/rules/candidates/B046-buqi.md「影响」栏。内含断言自检。
 * AI 编写；创始人 2026-12-06 授权默认审定。
 */
import { judgeAs } from '../../../../apps/huangli/server/almanac';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shichenOf, hourGan, wubuyu } from '../../../../apps/huangli/server/shichen';
import { dayFacts, nianZibai } from '../../../../apps/huangli/server/yuxiaji';
import { yueZibai } from '../../../../apps/huangli/server/today-extra';
import { EVENT_LIST, HIDDEN_EVENTS } from '../../../../apps/huangli/src/domain/almanacShared';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const WXG: Record<string, string> = Object.fromEntries([...GAN].map((g, i) => [g, '木木火火土土金金水水'[i]]));
const WXZ: Record<string, string> = Object.fromEntries([...ZHI].map((z, i) => [z, '水土木木土火火土金金土水'[i]]));
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const assert = (c: unknown, m: string) => { if (!c) throw new Error('自检失败：' + m); };

// 卷二段 99：干生支宝、比和和（专）、支生干义、干克支制、支克干伏（伐）
const cls = (gz: string) => { const a = WXG[gz[0]], b = WXZ[gz[1]]; return a === b ? '和' : SHENG[a] === b ? '宝' : SHENG[b] === a ? '义' : KE[a] === b ? '制' : '伏'; };
assert(['甲午', '己酉'].every((g) => cls(g) === '宝') && ['甲寅', '戊辰'].every((g) => cls(g) === '和') && ['甲子', '戊午'].every((g) => cls(g) === '义')
  && ['庚寅', '壬午'].every((g) => cls(g) === '制') && ['乙酉', '丙子'].every((g) => cls(g) === '伏'), '宝和义制伏原文例');

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
assert(days.length === 1461, '天数');
const F = Object.fromEntries(days.map((d) => [d, dayFacts(d)]));
assert(F['2025-01-01'].ganzhi === '庚午', '锚点 2025-01-01 庚午');
// 婚嫁要新人生肖才判得（judgeAs 会报错），日等级各条不计婚嫁
const EVS = EVENT_LIST.map((e) => e.id).filter((e) => !HIDDEN_EVENTS.includes(e) && e !== 'jiaqu');
const good = (t: string) => t === '上吉' || t === '次吉';
const out: Record<string, unknown> = { range: '2025-01-01..2028-12-31', days: days.length, events: EVS.length };

// ---- Q46-01 伐日（伏）大凶、制日小凶：现行只在《鳌头》公庭诉讼用（yuxiaji.ts 诉讼条），综合等级不看
{
  const fa = days.filter((d) => cls(F[d].ganzhi) === '伏'), zhi = days.filter((d) => cls(F[d].ganzhi) === '制');
  let faGood = 0, zhiGood = 0;
  const byEv: Record<string, number> = {};
  for (const ev of EVS) for (const d of [...fa, ...zhi]) {
    const j = judgeAs(ev as never, d);
    const t = zongheOf(d, ev as never, j.level, j.facts).tier as string;
    if (cls(F[d].ganzhi) === '伏' && good(t)) { faGood++; byEv[ev] = (byEv[ev] ?? 0) + 1; }
    if (cls(F[d].ganzhi) === '制' && good(t)) zhiGood++;
  }
  const top = Object.entries(byEv).sort((a, b) => b[1] - a[1]).slice(0, 5);
  out.Q46_01 = { 伐日天数: fa.length, 制日天数: zhi.length, 伐日上吉次吉_事x日: faGood, 制日上吉次吉_事x日: zhiGood, 伐日上吉次吉最多的事: top };
}

// ---- 时辰诸条：逐日 12 时
const HZ = [...ZHI];
const sc = (d: string, ev?: string) => shichenOf(d, ev as never);
{
  // Q46-02 五阴时（己庚辛壬癸时）不宜出军远行求财入宫见贵移徙嫁娶；五阳时宜
  const evs = ['jiaqu', 'banjia', 'chuxing', 'shangren', 'shoucai'];
  const r: Record<string, { 阴时吉大吉: number; 阳时凶大凶: number }> = {};
  for (const ev of evs) {
    let a = 0, b = 0;
    for (const d of days) sc(d, ev).hours.forEach((h, i) => {
      const yin = '己庚辛壬癸'.includes(hourGan(F[d].gan, i));
      if (yin && (h.verdict === '吉' || h.verdict === '大吉')) a++;
      if (!yin && (h.verdict === '凶' || h.verdict === '大凶')) b++;
    });
    r[ev] = { 阴时吉大吉: a, 阳时凶大凶: b };
  }
  out.Q46_02 = r;
  // Q46-03 时干入墓（乙未、壬辰、丙戌、辛丑时）；Q46-04 三奇入墓（乙日未时、丙丁日戌时）
  let rm = 0, rmGood = 0, sq = 0, sqGood = 0, wby = 0, wbyBad = 0;
  for (const d of days) {
    const hs = sc(d).hours;
    hs.forEach((h, i) => {
      const gz = hourGan(F[d].gan, i) + HZ[i];
      const ok = h.verdict === '吉' || h.verdict === '大吉';
      if (['乙未', '壬辰', '丙戌', '辛丑'].includes(gz)) { rm++; if (ok) rmGood++; }
      if ((F[d].gan === '乙' && HZ[i] === '未') || ('丙丁'.includes(F[d].gan) && HZ[i] === '戌')) { sq++; if (ok) sqGood++; }
      // Q46-05 五不遇：本书「时干克日干，甲忌庚、乙忌辛、丙忌壬、丁忌癸、戊忌甲」（阳克阳、阴克阴），与现行 shichen.ts wubuyu 逐时比
      const g = hourGan(F[d].gan, i), dg = F[d].gan;
      const b046 = KE[WXG[g]] === WXG[dg] && GAN.indexOf(g) % 2 === GAN.indexOf(dg) % 2;
      assert(b046 === wubuyu(dg, i), `五不遇 ${d} ${HZ[i]}`);
      if (b046) { wby++; if (!['凶', '大凶'].includes(h.verdict)) wbyBad++; }
    });
  }
  out.Q46_03 = { 时干入墓时数: rm, 其中现行吉大吉: rmGood };
  out.Q46_04 = { 三奇入墓日时数: sq, 其中现行吉大吉: sqGood };
  out.Q46_05 = { 五不遇时数: wby, 与现行推法逐时一致: true, 现行非凶的五不遇时: wbyBad, 注: '现行五不遇降一等（D-0019 第 4 条），贵登天门者次吉' };
}

// ---- Q46-08 本命行年忌刑冲破害、自刑日尤不可用：按 12 生肖逐日数（现行：冲否决或降等；刑只订婚；六害只婚嫁新人；破不看；本命日只提醒、自刑不算）
{
  const CHONG = (a: string, b: string) => (ZHI.indexOf(a) - ZHI.indexOf(b) + 12) % 12 === 6;
  const XING: Record<string, string> = { 子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };
  const PO: Record<string, string> = { 子: '酉', 酉: '子', 午: '卯', 卯: '午', 寅: '亥', 亥: '寅', 申: '巳', 巳: '申', 辰: '丑', 丑: '辰', 戌: '未', 未: '戌' };
  const HAI: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  const r: Record<string, Record<string, number>> = {};
  for (const m of ZHI) {
    const c = { 冲: 0, 刑: 0, 破: 0, 害: 0, 自刑: 0, 刑破害合计不含冲: 0 };
    for (const d of days) {
      const z = F[d].zhi;
      const x = XING[m] === z || XING[z] === m, p = PO[m] === z, h = HAI[m] === z;
      if (CHONG(m, z)) c.冲++;
      if (x && m !== z) c.刑++;
      if (x && m === z) c.自刑++;
      if (p) c.破++;
      if (h) c.害++;
      if ((x || p || h) && !CHONG(m, z)) c.刑破害合计不含冲++;
    }
    r[m] = c;
  }
  out.Q46_08 = r;
}

// ---- Q46-09 年月紫白五黄所到「最凶」；Q46-10 太岁十二神方（坐山×日，24 山×1461 天）
{
  const SHAN = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
  const SZ = Object.fromEntries(SHAN.map((s, i) => [s, ZHI.includes(s) ? s : SHAN[i + 1]]));
  const GONG: Record<string, number> = Object.fromEntries(SHAN.map((s, i) => [s, [1, 8, 3, 4, 9, 2, 7, 6][Math.floor(i / 3)]]));
  assert(GONG['子'] === 1 && GONG['壬'] === 1 && GONG['癸'] === 1 && GONG['艮'] === 8 && GONG['午'] === 9 && GONG['乾'] === 6 && GONG['亥'] === 6, '24 山入宫');
  // 入中星 n 顺飞：中→乾→兑→艮→离→坎→坤→震→巽，五黄落在第 (5-n) 位
  const gongOfStar5 = (n: number) => { const k = ((5 - n) % 9 + 9) % 9; return [5, 6, 7, 8, 9, 1, 2, 3, 4][k]; };
  assert(gongOfStar5(4) === 6, '书例：四绿入中，五黄飞乾');
  const STAR = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
  const lcYear = (d: string) => { const y = +d.slice(0, 4); return (y - 4) % 12 === ZHI.indexOf(F[d].yearZhi) ? y : y - 1; };
  const SUI12 = ['太岁', '太阳', '丧门', '太阴', '官符', '死符', '岁破', '龙德', '白虎', '福德', '吊客', '病符'];
  let nian = 0, yue = 0, either = 0;
  const shen: Record<string, number> = Object.fromEntries(SUI12.map((s) => [s, 0]));
  for (const d of days) {
    const ny = STAR.indexOf(nianZibai(lcYear(d)).star) + 1;
    const my = STAR.indexOf(yueZibai(F[d].yearZhi, F[d].monthNo)) + 1;
    const gn = gongOfStar5(ny), gm = gongOfStar5(my);
    for (const s of SHAN) {
      const a = GONG[s] === gn, b = GONG[s] === gm;
      if (a) nian++;
      if (b) yue++;
      if (a || b) either++;
      shen[SUI12[(ZHI.indexOf(SZ[s]) - ZHI.indexOf(F[d].yearZhi) + 12) % 12]]++;
    }
  }
  out.Q46_09 = { 坐山x日: SHAN.length * days.length, 年五黄到坐山: nian, 月五黄到坐山: yue, 年或月: either, 注: '现行：动工（山重）类不看五黄；不动工的只在年五黄到坐向时提醒（xiangzhu.ts xiangzhuOf）' };
  out.Q46_10 = { 坐山x日: SHAN.length * days.length, 各神: shen, 凶神不含岁破合计: ['太岁', '丧门', '官符', '死符', '白虎', '吊客', '病符'].reduce((a, k) => a + shen[k], 0), 吉神合计: ['太阳', '太阴', '龙德', '福德'].reduce((a, k) => a + shen[k], 0) };
}

console.log(JSON.stringify(out, null, 1));
