/**
 * B014 段 j67（卷六、卷七）补齐候选对现行判定（规则集 1.29.0）的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下）：
 *   npx esbuild ../../docs/sources/scripts/B014-选择求真/s7_j67.ts --bundle --platform=node --format=esm --outfile=<草稿>/x.mjs && node <草稿>/x.mjs
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天；候选编号见 docs/rules/candidates/B014-buqi-j67.md。
 * 计法同 s7_j4.ts：「天数」＝本书说法与现行可能不同的天数（改后可能变的上限），另给这些天现行专项、综合等级分布。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

type F = ReturnType<typeof dayFacts>;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(iso(t));
if (days.length !== 1461) throw new Error('days');
const tierOf = (d: string, ev: EventId) => {
  const f = dayFacts(d);
  return zongheOf(d, ev, judge(ev, d, undefined, f).level, f, duizhaoOf(d, ev, f)).tier as string;
};
const dist = (l: string[]) => l.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
const run = (name: string, ev: EventId, hit: (f: F, d: string) => boolean, extra: Record<string, unknown> = {}) => {
  const sel = days.filter((d) => hit(dayFacts(d), d));
  console.log(JSON.stringify({ 候选: name, 事: ev, 天数: sel.length, 专项等级: dist(sel.map((d) => judge(ev, d).level)), 综合等级: dist(sel.map((d) => tierOf(d, ev))), ...extra }));
  return sel;
};
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const kong = (gz: string) => { const i = JIAZI.indexOf(gz); const s = i - (i % 10); return ZHI[(s + 10) % 12] + ZHI[(s + 11) % 12]; };

// ---- J67-01 盖屋封顶：火星日忌苫盖（卷六 245「火星日忌苫盖，余事不忌，有制无妨」）。火星日同 yuxiaji.ts HUOXING（《玉匣记》火星日，原文笔误已校）。
const HUOXING = ['乙丑甲戌癸未壬辰辛丑庚戌己未', '甲子癸酉壬午辛卯庚子己酉戊午', '壬申辛巳庚寅己亥戊申丁巳'];
const isHuoxing = (f: F) => { const s = HUOXING[(f.monthNo - 1) % 3]; return [...Array(s.length / 2).keys()].some((i) => s.slice(2 * i, 2 * i + 2) === f.ganzhi); };
run('J67-01 盖屋封顶逢火星日', 'gaiwu', isHuoxing);

// ---- J67-02 山重类坐山逢炙退（卷六 245、246：炙退造葬忌坐山，太岁三合死位；申子辰年卯、寅午戌年酉、巳酉丑年子、亥卯未年午）
const ZHITUI: Record<string, string> = { 申: '卯', 子: '卯', 辰: '卯', 寅: '酉', 午: '酉', 戌: '酉', 巳: '子', 酉: '子', 丑: '子', 亥: '午', 卯: '午', 未: '午' };
for (const shan of '子午卯酉') run(`J67-02 竖造坐${shan}山逢炙退（按立春换年）`, 'xiuzao', (f) => ZHITUI[f.yearZhi] === shan, { 坐山: shan });

// ---- J67-03 山命贵禄马空（卷六 285）：坐山之支为贵人、禄、马，而日柱旬空落此支，且日干（马看日支三合）以此支为贵、禄、马
const YANG = '未申酉亥丑子丑寅卯巳', YIN = '丑子亥酉未申未午巳卯', LU = '寅卯巳午巳午申酉亥子';
const MA: Record<string, string> = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
const shanKong = (z: string, gz: string) => {
  if (!kong(gz).includes(z)) return false;
  const g = GAN.indexOf(gz[0]);
  return YANG[g] === z || YIN[g] === z || LU[g] === z || MA[gz[1]] === z;
};
let tot = 0;
for (const z of ZHI) {
  const n = JIAZI.filter((gz) => shanKong(z, gz)).length;
  tot += n;
  if (z === '子') run('J67-03 竖造坐子山逢山命贵禄马空（例）', 'xiuzao', (f) => shanKong('子', f.ganzhi), { 六十日中: n });
}
console.log(JSON.stringify({ 候选: 'J67-03 十二支山命三空合计（六十甲子中）', 日数: tot }));
