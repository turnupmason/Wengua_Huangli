/**
 * B055《道门定制》S7：对照现行判定，逐日实算影响天数（只读 apps/huangli，不改代码）。
 * 跑法（在 apps/huangli 下）：
 *   ./node_modules/.bin/esbuild ../../docs/sources/scripts/B055-道门定制/s7-impact.ts --bundle --platform=node --format=cjs --loader:.jsonl=text --outfile=<草稿>/s7.cjs && node <草稿>/s7.cjs
 * 范围：2025-01-01 至 2028-12-31（与 CHANGES 对照表同口径，1461 天），综合等级用 zongheOf，时辰用 shichenOf。
 * 结果写进 docs/rules/candidates/B055-buqi.md 各条「影响天数」。
 */
import { judgeAs } from '../../../../apps/huangli/server/almanac';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shichenOf } from '../../../../apps/huangli/server/shichen';

const BAJIE = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const tierOf = (ev: string, d: string) => {
  const j = judgeAs(ev as never, d);
  return { j, tier: zongheOf(d, ev as never, j.level, j.facts).tier as string };
};
const good = (t: string) => t === '上吉' || t === '次吉';
const count = (rows: { tier: string }[]) => rows.reduce((a: Record<string, number>, r) => ((a[r.tier] = (a[r.tier] ?? 0) + 1), a), {});
const out: Record<string, unknown> = { range: '2025-01-01..2028-12-31', days: days.length };
const F = Object.fromEntries(days.map((d) => [d, judgeAs('jisi' as never, d).facts]));
const WU = (d: string) => ['戊辰', '戊戌'].includes(F[d].ganzhi);

// C01–C03：戊辰、戊戌日，祈福还愿、设斋建醮、求子、祭祀拜神的综合等级（本书卷一 p6、p10：不可上章）
for (const ev of ['qifu', 'shezhai', 'qiusi', 'jisi']) {
  const rows = days.filter(WU).map((d) => ({ d, ...tierOf(ev, d) }));
  out[`C01_${ev}_戊辰戊戌`] = {
    total: rows.length,
    good: rows.filter((r) => good(r.tier)).map((r) => `${r.d} ${r.j.facts.ganzhi} ${r.tier}`),
    tiers: count(rows),
    noteShown: rows.filter((r) => r.j.cautions.some((c) => c.includes('道门定制'))).length,
  };
}
// C04：例外——戊辰戊戌逢三元（正月、七月、十月十五）、八节（交节当日）、三会（本书未列日期；按 B013《鳌头通书》书页 301「大会日」：正月初七、七月初七、十月十五）
out.C04_三元 = days.filter((d) => WU(d) && F[d].lunarDay === 15 && [1, 7, 10].includes(F[d].lunarMonth));
out.C04_八节 = days.filter((d) => WU(d) && BAJIE.includes(F[d].jieqi)).map((d) => `${d} ${F[d].ganzhi} ${F[d].jieqi}`);
out.C04_三会 = days.filter((d) => WU(d) && ((F[d].lunarMonth === 1 && F[d].lunarDay === 7) || (F[d].lunarMonth === 7 && F[d].lunarDay === 7) || (F[d].lunarMonth === 10 && F[d].lunarDay === 15)));

// C05：天门开时（卷一 p6）：阳日（子寅辰午申戌）阴时、阴日阳时。设斋建醮、祈福还愿的时辰综合与之不合的天数／时数
const YANG = '子寅辰午申戌';
for (const ev of ['shezhai', 'qifu']) {
  let slotsGoodNotOpen = 0, slotsOpenBad = 0, daysAny = 0;
  for (const d of days) {
    const dayYang = YANG.includes(F[d].zhi);
    const hs = shichenOf(d, ev as never).hours;
    let hit = false;
    for (const h of hs) {
      const open = dayYang !== YANG.includes(h.zhi);
      const g = ['大吉', '吉', '次吉'].includes(h.verdict);
      if (g && !open) { slotsGoodNotOpen++; hit = true; }
      if (open && ['凶', '大凶'].includes(h.verdict)) slotsOpenBad++;
    }
    if (hit) daysAny++;
  }
  out[`C05_${ev}_天门开时`] = { 吉时却非天门开_时数: slotsGoodNotOpen, 天门开却凶_时数: slotsOpenBad, 有吉时非天门开的天数: daysAny };
}

// C06：司命日（卷七 p106）按病者纳音五行
const SIMING: Record<string, string[]> = { 水: ['己丑', '乙未'], 木: ['庚申', '辛酉'], 火: ['壬子', '癸丑'], 土: ['甲寅', '乙卯'], 金: ['丙午', '丁巳'] };
out.C06_司命日 = Object.fromEntries(Object.entries(SIMING).map(([k, v]) => [k, days.filter((d) => v.includes(F[d].ganzhi)).length]));

// C07：庚申、月晦（卷十 p156）
out.C07_庚申 = days.filter((d) => F[d].ganzhi === '庚申').length;
out.C07_月晦 = days.filter((d) => F[d].lunarDay === F[d].lunarMonthDays).length;

// C08：安宅章小注「天空及开日皆宜修」（卷七 p99）——开日修造、动土的综合等级与玉匣记专项
for (const ev of ['xiuzao', 'dongtu']) {
  const rows = days.filter((d) => F[d].jianchu === '开').map((d) => ({ d, ...tierOf(ev, d) }));
  out[`C08_${ev}_开日`] = { total: rows.length, tiers: count(rows), yuxiaji: rows.reduce((a: Record<string, number>, r) => ((a[r.j.level] = (a[r.j.level] ?? 0) + 1), a), {}) };
}

// C09：安坟墓章、冢讼章所犯（卷七 p101；卷一 p19）——安葬现行已忌的建、破
{
  const rows = days.filter((d) => ['建', '破'].includes(F[d].jianchu)).map((d) => ({ d, ...tierOf('anzang', d) }));
  out.C09_anzang_建破 = { total: rows.length, tiers: count(rows) };
}
console.log(JSON.stringify(out, null, 1));
