// B051《素问》S7：与现行规则逐日实算影响天数（2025-01-01 至 2028-12-31）。不改代码，只读 apps/huangli/server。
// 用法（在 apps/huangli 目录）：npx tsx ../../docs/sources/scripts/B051-黄帝内经素问/s7_impact.ts
import { EVENTS, dayFacts, judge, isTuWang, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import YQ from '../../../../apps/huangli/server/data/B051-yunqi-60.json';
import YQDOC from '../../../sources/data/B051-yunqi-60.json';

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const tier = (date: string, ev: string, f: DayFacts) => zongheOf(date, ev as never, judge(ev as never, date, undefined, f).level, f, duizhaoOf(date, ev as never, f)).tier;

// B051-S01 土王用事：《素问》太阴阳明论段 141「四時……各十八日寄治」按日数：四立日前 18 日起至四立前一日
const liDays = new Set<string>();
for (const d of days) { const j = dayFacts(d).jieqi; if (['立春', '立夏', '立秋', '立冬'].includes(j)) liDays.add(d); }
const suwen = new Set<string>();
for (const li of liDays) for (let i = 1; i <= 18; i++) suwen.add(addDays(li, -i));
const cur = days.filter((d) => isTuWang(d));
const diff = days.filter((d) => isTuWang(d) !== suwen.has(d));
console.log(`S01 四立 ${liDays.size} 个；现行土王用事 ${cur.length} 天，按《素问》十八日 ${days.filter((d) => suwen.has(d)).length} 天，逐日不同 ${diff.length} 天：${diff.join(' ')}`);
const hit: Record<string, number> = {};
let pairs = 0;
for (const d of diff) {
  const f = dayFacts(d); const g = { ...f, tuWang: !f.tuWang };
  for (const e of EVENTS) { if (tier(d, e.id, f) !== tier(d, e.id, g)) { hit[e.label] = (hit[e.label] ?? 0) + 1; pairs++; } }
}
console.log(`S01 综合等级会变的「事×日」${pairs} 个：${JSON.stringify(hit)}`);

// B051-S02 月郭空无治（八正神明论段 135）：求医就诊逢朔、晦只加提醒（不改等级）
const kong = days.filter((d) => { const f = dayFacts(d); return f.lunarDay === 1 || f.lunarDay === f.lunarMonthDays; });
const tiers: Record<string, number> = {};
for (const d of kong) { const t = tier(d, 'qiuyi', dayFacts(d)); tiers[t] = (tiers[t] ?? 0) + 1; }
console.log(`S02 朔晦（月郭空）${kong.length} 天；求医就诊现行等级分布 ${JSON.stringify(tiers)}；只加提醒，等级变 0`);

// B051-S03 六气交司起点：今日页（apps/huangli/server/today-extra.ts 五运六气段）已以大寒为初之气、运气年界，与商务本新校正「前岁大寒日」同；口径相同，影响 0 天，只建议改说明文字（不逐日算）。
console.log(`S04 apps 内 B051-yunqi-60.json 与 docs 版六十年逐年数据相同：${JSON.stringify(YQ.years) === JSON.stringify(YQDOC.years)}；notes 不同：${JSON.stringify(YQ.notes) !== JSON.stringify(YQDOC.notes)}`);
