import { readFileSync } from 'node:fs';
import { judge, dayFacts, baishiJi, jiuxing, qifu } from 'D:/Wengua_Huangli/.claude/worktrees/book-zejishu-36f15e/apps/huangli/server/yuxiaji.ts';
const D = 'D:/Wengua_Huangli/.claude/worktrees/book-zejishu-36f15e/docs/sources/data/';
const ja = JSON.parse(readFileSync(D + 'B081-jiaqu-anzang.json', 'utf8'));
const MON = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const days: string[] = [];
for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const tally = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
// 安葬
const az: Record<string, number> = {}, azWhy: Record<string, number> = {}, curGood: Record<string, number> = {};
let jianInList = 0;
for (const d of days) {
  const f = dayFacts(d);
  const inB = ja.anzang_jiri[MON[f.monthNo - 1]].includes(f.ganzhi);
  const j = judge('anzang', d);
  if (inB) { tally(az, j.level); for (const x of j.ji) tally(azWhy, x.replace(/[（(].*$/, '').slice(0, 14)); if (f.jianchu === '建') jianInList++; }
  else if (j.level !== '忌') tally(curGood, j.level);
}
console.log('安葬: B081 吉日 under current', az, 'current 吉 not in B081', curGood, 'B081 吉日 that are 建日', jianInList);
console.log('安葬 忌 reasons', Object.entries(azWhy).sort((a, b) => b[1] - a[1]).slice(0, 15));
// 嫁娶（只看与生肖无关的忌）
const jq: Record<string, number> = {};
for (const d of days) {
  const f = dayFacts(d);
  if (!ja.jiaqu_jiri[MON[f.monthNo - 1]].includes(f.ganzhi)) continue;
  const why = [f.zhi === '亥' && '亥日', f.jianchu === '闭' && '闭日', ...baishiJi(f).map((w) => w.name), !jiuxing(f).good && '九星凶'].filter(Boolean) as string[];
  tally(jq, why.length ? why.join('+') : '无通用忌');
}
console.log('嫁娶: B081 吉日 vs current non-couple 忌', jq);
// 大葬/小葬 sets equal to current DAZANG/XIAOZANG checked by eye; 祈福 甲子
console.log('qifu 甲子', qifu(dayFacts('2026-01-01')).verdict, dayFacts('2026-01-01').ganzhi);
