/**
 * B085 候选影响天数：数 2026–2035 十年里落在指定「节气月 × 日干支」格的日子，÷10 得每年天数；并列出现行该格的臞仙、历学会通两票。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . "docs/sources/scripts/B085-选择/days.ts"
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import DZ from '../../../../apps/huangli/server/data/duizhao-720.json';
import { dayFacts } from '../../../../apps/huangli/server/yuxiaji';

const M = DZ.months as unknown as Record<string, Record<string, { quxian: string; lixue: { yi: string[]; ji?: string[] } }>>;
const CELLS: [string, number, string][] = [['Q1', 6, '壬子'], ['L1', 1, '甲午'], ['L1', 2, '丁丑'], ['L1', 2, '甲申'], ['L1', 5, '丙辰'], ['L2', 4, '丁卯']];
const n: Record<string, number> = {};
const dates: Record<string, string[]> = {};
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2035, 11, 31); t += 864e5) {
  const d = new Date(t).toISOString().slice(0, 10);
  const f = dayFacts(d);
  const k = `${f.monthNo}|${f.ganzhi}`;
  n[k] = (n[k] ?? 0) + 1;
  (dates[k] ??= []).push(d);
}
for (const [id, m, gz] of CELLS) {
  const c = M[String(m)][gz];
  console.log(`${id} ${m}月${gz}：十年 ${n[`${m}|${gz}`] ?? 0} 天（每年约 ${((n[`${m}|${gz}`] ?? 0) / 10).toFixed(1)}）；例 ${(dates[`${m}|${gz}`] ?? []).slice(0, 3).join('、')}；现行臞仙「${c.quxian}」，历学会通 宜[${c.lixue.yi.join('、')}] 忌[${(c.lixue.ji ?? []).join('、')}]`);
}
