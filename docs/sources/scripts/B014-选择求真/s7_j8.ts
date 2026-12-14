/**
 * B014 段 j8（卷八 辨伪）补齐候选对现行判定（规则集 1.29.0）的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下；本机 vite-node 载入失败，用 esbuild 打包）：
 *   npx esbuild ../../docs/sources/scripts/B014-选择求真/s7_j8.ts --bundle --platform=node --format=esm --outfile=<草稿>/x.mjs && node <草稿>/x.mjs
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天；候选编号见 docs/rules/candidates/B014-buqi-j8.md。
 * 计法同 s7_j4.ts：「天数」＝本书说法与现行可能不同的天数（改后可能变的上限），另给这些天现行专项、综合等级分布。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { b050Of } from '../../../../apps/huangli/server/b050';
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

// ---- J8-01 罗天大退日（373）：本书「十二虎」「廿七虎」，现行 b050.ts DATUI 作十三寅、廿七卯；本书并辨为伪例
const BOOK: [number, string][] = [[1, '子'], [3, '未'], [5, '午'], [9, '酉'], [11, '卯'], [12, '寅'], [17, '丑'], [21, '子'], [25, '戌'], [27, '寅'], [29, '申']];
const NOW: [number, string][] = [[1, '子'], [3, '未'], [5, '午'], [9, '酉'], [11, '卯'], [13, '寅'], [17, '丑'], [21, '子'], [25, '戌'], [27, '卯'], [29, '申']];
const on = (l: [number, string][], f: F) => l.some(([d, z]) => d === f.lunarDay && z === f.zhi);
for (const ev of ['pochou', 'gaizang', 'shoumu', 'shengji', 'shigu'] as EventId[]) {
  const noted = days.filter((d) => b050Of(ev, dayFacts(d)).notes.includes('大退日')).length;
  run(`J8-01 ${ev} 大退日两说不同的日子（现行提醒 ${noted} 天）`, ev, (f) => on(BOOK, f) !== on(NOW, f), { 现行提醒天数: noted });
}

// ---- J8-02 横天朱雀（385–386）：本书「一并删除」；现行搬家廿五不能用、出火廿五降一等、安葬立碑十七降一等、婚嫁初一提醒
run('J8-02 搬家入宅 廿五（现行不能用）', 'banjia', (f) => f.lunarDay === 25);
run('J8-02 出火 廿五（现行降一等）', 'chuhuo', (f) => f.lunarDay === 25);
run('J8-02 安葬 十七（现行降一等）', 'anzang', (f) => f.lunarDay === 17);
run('J8-02 立碑 十七（现行降一等）', 'libei', (f) => f.lunarDay === 17);
// 婚嫁择日要填新人生肖才能判，这里只数天数（现行初一只提醒，等级不变）
console.log(JSON.stringify({ 候选: 'J8-02 婚嫁 初一（现行只提醒）', 事: 'jiaqu', 天数: days.filter((d) => dayFacts(d).lunarDay === 1).length }));

// ---- J8-03 冲丁煞（380）：本书双山两日（丙、庚），称「新添」不录；现行按《剋择讲义》单山三分金，填了坐向才提醒，不改等级
const CHONGDING: Record<string, string[]> = { 子癸: ['丙午', '庚午'], 丑艮: ['丁未', '辛未'], 寅甲: ['丙申', '庚申'], 卯乙: ['丁酉', '辛酉'], 辰巽: ['丙戌', '庚戌'], 巳丙: ['丁亥', '辛亥'], 午丁: ['丙子', '庚子'], 未坤: ['丁丑', '辛丑'], 申庚: ['丙寅', '庚寅'], 酉辛: ['丁卯', '辛卯'], 戌乾: ['丙辰', '庚辰'], 亥壬: ['丁巳', '辛巳'] };
for (const [k, v] of Object.entries(CHONGDING)) if (k === '子癸') console.log(JSON.stringify({ 候选: 'J8-03 冲丁煞（本书，子癸山）', 天数: days.filter((d) => v.includes(dayFacts(d).ganzhi)).length, 说明: '只在填了坐向时提醒，等级不变；每山每年约 12 天' }));
