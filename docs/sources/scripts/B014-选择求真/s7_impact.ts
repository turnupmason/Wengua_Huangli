/**
 * B014 S7：《选择求真》候选对现行判定（规则集 1.29.0）的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下）：npx vite-node ../../docs/sources/scripts/B014-选择求真/s7_impact.ts
 *   本机 Node 26 下 vite-node 载入失败（ERR_LOAD_URL，连一行脚本也载不进），2026-12-14 实际用：
 *   npx esbuild ../../docs/sources/scripts/B014-选择求真/s7_impact.ts --bundle --platform=node --format=esm --outfile=<草稿>/s7.mjs && node <草稿>/s7.mjs
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天；候选编号见 docs/rules/candidates/B014-buqi.md。
 * 计法：「影响天数」＝现行因该项判忌（或降等）的天数，即改后可能变的上限；另给这些天现行综合等级分布。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
console.assert(days.length === 1461, 'days');
const tierOf = (d: string, ev: EventId) => {
  const f = dayFacts(d);
  const lv = judge(ev, d, undefined, f).level;
  return zongheOf(d, ev, lv, f, duizhaoOf(d, ev, f)).tier as string;
};
const dist = (l: string[]) => l.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
const run = (name: string, ev: EventId, hit: (f: ReturnType<typeof dayFacts>) => boolean) => {
  const sel = days.filter((d) => hit(dayFacts(d)));
  const lv = sel.map((d) => judge(ev, d).level);
  console.log(JSON.stringify({ 候选: name, 事: ev, 天数: sel.length, 专项等级: dist(lv), 综合等级: dist(sel.map((d) => tierOf(d, ev))) }));
};
const JUEYAN = ['丁卯', '甲子', '癸酉', '庚午'];
const m0 = (f: ReturnType<typeof dayFacts>) => (f.monthNo - 1) % 4;
run('B014-01 安床建平收不忌（只忌破）', 'anchuang', (f) => ['建', '平', '收'].includes(f.jianchu));
run('B014-02 作灶丙日不忌（驳丙丁不作灶）', 'anzao', (f) => f.gan === '丙');
run('B014-03 作灶正绝烟火日不忌（以伪传伪）', 'anzao', (f) => JUEYAN[m0(f)] === f.ganzhi);
run('B014-04 订婚定亲月忌日不忌（月忌日不忌嫁娶）', 'dinghun', (f) => [5, 14, 23].includes(f.lunarDay));
// 婚嫁俗忌提醒（judgeMarriage 的 folk 列表，只作提醒、不改等级）：只数出现提醒的天数
const cnt = (h: (f: ReturnType<typeof dayFacts>) => boolean) => days.filter((d) => h(dayFacts(d))).length;
console.log(JSON.stringify({ 候选: 'B014-05 婚嫁披麻、红纱提醒加胡晖驳语', 披麻天数: cnt((f) => '子酉午卯'[(f.monthNo - 1) % 4] === f.zhi), 红纱天数: cnt((f) => (f.monthNo - 1) % 3 === 2 && f.zhi === '丑'), 等级变化: 0 }));
