/**
 * B055《道门定制》S7：对照现行判定，数影响天数（只读 apps/huangli，不改代码）。
 * 跑法（在 apps/huangli 下）：
 *   ./node_modules/.bin/esbuild ../../docs/sources/scripts/B055-道门定制/s7-impact.ts --bundle --platform=node --format=cjs --loader:.jsonl=text --outfile=<草稿>/s7.cjs && node <草稿>/s7.cjs
 * 范围：2025-01-01 至 2028-12-31（与 CHANGES 对照表同口径），综合等级用 zongheOf。
 */
import { judgeAs } from '../../../../apps/huangli/server/almanac';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';

const BAJIE = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const tierOf = (ev: string, d: string) => {
  const j = judgeAs(ev as never, d);
  return { j, tier: zongheOf(d, ev as never, j.level, j.facts).tier as string };
};
const good = (t: string) => t === '上吉' || t === '次吉';
const out: Record<string, unknown> = { range: '2025-01-01..2028-12-31', days: days.length };

// C01/C02：戊辰、戊戌日，祈福还愿、设斋建醮、求子的综合等级（本书：不可上章）
for (const ev of ['qifu', 'shezhai', 'qiusi', 'jisi']) {
  const rows = days.map((d) => ({ d, ...tierOf(ev, d) })).filter((r) => ['戊辰', '戊戌'].includes(r.j.facts.ganzhi));
  out[`${ev}_戊辰戊戌`] = {
    total: rows.length,
    good: rows.filter((r) => good(r.tier)).map((r) => `${r.d} ${r.j.facts.ganzhi} ${r.tier}`),
    tiers: rows.reduce((a: Record<string, number>, r) => ((a[r.tier] = (a[r.tier] ?? 0) + 1), a), {}),
    noteShown: rows.filter((r) => r.j.cautions.some((c) => c.includes('道门定制'))).length,
    bajie: rows.filter((r) => BAJIE.includes(r.j.facts.jieqi)).map((r) => `${r.d} ${r.j.facts.ganzhi} ${r.j.facts.jieqi}`),
  };
}
// C03：庚申日、月晦日（今日资料候选）
out['庚申'] = days.filter((d) => judgeAs('jisi' as never, d).facts.ganzhi === '庚申').length;
out['月晦'] = days.filter((d) => { const f = judgeAs('jisi' as never, d).facts; return f.lunarDay === f.lunarMonthDays; }).length;
// C06：开日 修造起房／动土 的综合等级分布（本书安宅章小注「天空及开日皆宜修」）
for (const ev of ['xiuzao', 'dongtu']) {
  try {
    const rows = days.map((d) => ({ d, ...tierOf(ev, d) })).filter((r) => r.j.facts.jianchu === '开');
    out[`${ev}_开日`] = { total: rows.length, tiers: rows.reduce((a: Record<string, number>, r) => ((a[r.tier] = (a[r.tier] ?? 0) + 1), a), {}) };
  } catch (e) { out[`${ev}_开日`] = String(e); }
}
// C04：设斋建醮逢 三元（正月十五、七月十五、十月十五）且为戊辰戊戌者（本书：遇三元不忌）
out['shezhai_三元戊'] = days.filter((d) => { const f = judgeAs('shezhai' as never, d).facts; return ['戊辰', '戊戌'].includes(f.ganzhi) && f.lunarDay === 15 && [1, 7, 10].includes(f.lunarMonth); });
console.log(JSON.stringify(out, null, 1));
