// B090 S7：用 lunar-javascript（与 apps/huangli/server/yuxiaji.ts dayFacts 同一取法）导出 2025-01-01～2028-12-31 逐日四柱与节气表，供 s7_impact.py 计算影响天数。
// 年柱按立春当天换（getYearInGanZhiByLiChun），月柱按交节当天换（getMonthInGanZhi），日柱 getDayInGanZhi。
// 用法：node s7_dump_pillars.cjs <lunar-javascript 目录> <输出 json>
// AI 录入整理；创始人 2026-12-06 授权默认审定。
const path = require('path');
const fs = require('fs');
const [, , libDir, out] = process.argv;
if (!libDir || !out) throw new Error('用法：node s7_dump_pillars.cjs <lunar-javascript 目录> <输出 json>');
const { Solar } = require(path.resolve(libDir));
const days = [];
const d = new Date(Date.UTC(2025, 0, 1));
const end = Date.UTC(2028, 11, 31);
for (; d.getTime() <= end; d.setUTCDate(d.getUTCDate() + 1)) {
  const l = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).getLunar();
  days.push({ date: d.toISOString().slice(0, 10), y: l.getYearInGanZhiByLiChun(), m: l.getMonthInGanZhi(), d: l.getDayInGanZhi() });
}
// 各年节气（取 2024–2029 的表，键为 lunar-javascript 的节气名；本年年底的冬至键名是 DONG_ZHI）
const jq = {};
for (let y = 2024; y <= 2029; y++) {
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  for (const [k, v] of Object.entries(t)) jq[`${y}:${k}`] = v.toYmd();
}
fs.writeFileSync(out, JSON.stringify({ days, jq }));
console.log(`写出 ${days.length} 天`);
