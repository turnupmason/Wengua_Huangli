// B083《择吉术》（协纪选·附录，与 B007 卷三十五同源）逐月吉日表对照现行判定（规则集见 RULESET；只读，不改代码）。
// 用法补：在 apps/huangli 下 npx tsx ../../docs/sources/scripts/B083-择吉术/cmp.ts > ../../docs/sources/scripts/B083-择吉术/cmp-result.txt（vite-node 亦可）
// 用法（在 apps/huangli 下）：npx vite-node ../../docs/sources/scripts/B083-择吉术/cmp.ts
// 输出：每个对应入口在 2025-01-01～2028-12-31 中，「书中吉日」各落在现行综合等级哪一级，以及现行上吉／次吉而书不列的天数。
// 结果抄入 docs/rules/candidates/B083-buqi.md「影响天数」列。AI 录入整理；创始人 2026-12-06 授权默认审定。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { RULESET } from '../../../../apps/huangli/src/domain/almanacShared';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const HERE = dirname(fileURLToPath(import.meta.url));
const D = resolve(HERE, '../../data/');
const fulu = JSON.parse(readFileSync(resolve(D, 'B083-xieji-fulu.json'), 'utf8')).sections as Record<string, { tables: string[][][] }>;
const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const GZ = /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g;
const toks = (s: string) => (s.replace(/（[^）]*）|\([^)]*\)/g, '').match(GZ) ?? []);
const sec = (p: string) => Object.entries(fulu).find(([k]) => k.startsWith(p + ' '))![1].tables;
function monthly(p: string, t = 0): Record<string, Set<string>> {
  const out: Record<string, Set<string>> = {};
  for (const r of sec(p)[t].slice(1)) {
    let m = MON.find((x) => r[0].startsWith(x)) ?? '';
    if (r[0].includes('十二月')) m = '十二月';
    if (r[0].startsWith('二月（原印「二三」')) m = '二月';
    out[m] = new Set(toks(r.slice(1).join(' ')));
  }
  return out;
}
// 书中已据 B007 卷三十五或本书他处核定的读法（见 docs/sources/books/B083/yiwu.md G 组）
const FIX: Record<string, Record<string, string[]>> = {
  '3.11': { 十月: ['辛未'] }, '3.13': { 九月: ['丙午'], 十月: ['丁未'] }, '3.25': { 十一月: ['庚申'] },
};
const LISTS: [string, EventId, Record<string, Set<string>>][] = [];
for (const [p, ev, t] of [['3.11', 'jiama', 0], ['3.12', 'dingsang', 0], ['3.13', 'xiuchu', 0], ['3.14', 'anmen', 0], ['3.16', 'kaiguang', 0],
  ['3.18', 'niulan', 0], ['3.19', 'majiu', 0], ['3.20', 'yangcan', 0], ['3.22', 'pochou', 0], ['3.25', 'chengfu', 0], ['3.25', 'chuling', 1]] as [string, EventId, number][]) {
  const m = monthly(p, t);
  for (const [mm, add] of Object.entries(FIX[p] ?? {})) if (!(p === '3.25' && t === 1)) add.forEach((x) => m[mm]?.add(x));
  LISTS.push([`${p}`, ev, m]);
}
const SHOUMU: Record<string, string> = { 正月: '庚寅', 二月: '辛卯', 三月: '戊辰', 四月: '己巳', 五月: '壬午', 六月: '癸未', 七月: '庚申', 八月: '辛酉', 九月: '戊戌', 十月: '己亥', 十一月: '壬子', 十二月: '癸丑' };
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const tierOf = (ev: EventId, d: string) => { const f = dayFacts(d); const j = judge(ev, d, undefined, f); return zongheOf(d, ev, j.level, f).tier; };
const row = (name: string, ev: EventId, inList: (d: string) => boolean) => {
  const hit: Record<string, number> = {}; let goodNot = 0, n = 0;
  for (const d of days) {
    const tier = tierOf(ev, d);
    if (inList(d)) { n++; hit[tier] = (hit[tier] ?? 0) + 1; } else if (tier === '上吉' || tier === '次吉') goodNot++;
  }
  const bad = (hit['凶'] ?? 0) + (hit['大凶'] ?? 0);
  console.log(`${name}\t${ev}\t书中吉日 ${n} 天：${JSON.stringify(hit)}；其中现行凶／大凶 ${bad}；现行上吉次吉而书不列 ${goodNot}`);
};
console.log(`规则集 ${RULESET.id}@${RULESET.version}；区间 2025-01-01～2028-12-31（${days.length} 天）`);
for (const [p, ev, m] of LISTS) row(p, ev, (d) => { const f = dayFacts(d); return m[MON[f.monthNo - 1]]?.has(f.ganzhi) ?? false; });
row('3.21 合寿木木建日', 'shoumu', (d) => { const f = dayFacts(d); return SHOUMU[MON[f.monthNo - 1]] === f.ganzhi; });
const XITOU = new Set([3, 4, 8, 9, 10, 11, 13, 14, 15, 22, 23, 26, 27]);
row('3.8 洗头日（日数或申酉亥子日，除建破平收）', 'muyu', (d) => { const f = dayFacts(d); return (XITOU.has(f.lunarDay) || '申酉亥子'.includes(f.zhi)) && !'建破平收'.includes(f.jianchu); });

// ---- 2026-12-14 补：S7 其余候选逐日实算（buqi.md 各条「影响天数」）
import { deShen, dayHuangHei } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
const fuluAll = JSON.parse(readFileSync(resolve(D, 'B083-xieji-fulu.json'), 'utf8'));
const bj = fuluAll.yinyang_bujiang['阴阳不将'].tables[0].slice(1) as string[][];
const BUJIANG: Record<string, Set<string>> = Object.fromEntries(bj.map((r) => [r[0], new Set(toks(r[2]))]));
// 嫁娶要新人生肖才能算综合等级，这里只数不将日，并看当天《协纪》月表那一票（duizhao 协纪 verdict）
{ const v: Record<string, number> = {}; let n = 0;
  for (const d of days) { const f = dayFacts(d); if (!BUJIANG[MON[f.monthNo - 1]]?.has(f.ganzhi)) continue; n++;
    const k = duizhaoOf(d, 'jiaqu', f).books.find((b) => b.id === 'xieji')!.verdict ?? '无'; v[k] = (v[k] ?? 0) + 1; }
  console.log(`阴阳不将（嫁娶）\tjiaqu\t不将日 ${n} 天；当天《协纪》月表嫁娶一票：${JSON.stringify(v)}`); }
// 养子：宜天德、月德、天德合、月德合、黄道、益后、续世（有一即算）
const YANGZI = ['天德', '月德', '天德合', '月德合', '益后', '续世'];
row('3.17 养子（天月德及合、黄道、益后、续世有一）', 'yangzi', (d) => {
  const f = dayFacts(d); const xj = duizhaoOf(d, 'yangzi', f).books.find((b) => b.id === 'xieji')!;
  return dayHuangHei(f).label === '黄道' || deShen(f).some((x) => YANGZI.includes(x)) || xj.jishen.some((x) => YANGZI.includes(x));
});
// 天贼：《协纪》正丑逆行 与 现行通书排法（正辰……）逐日比较
const TZ_TONG: Record<string, string> = { 寅: '辰', 卯: '酉', 辰: '寅', 巳: '未', 午: '子', 未: '巳', 申: '戌', 酉: '卯', 戌: '申', 亥: '丑', 子: '午', 丑: '亥' };
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const tzXieji = (mz: string) => ZHI[(1 - ((ZHI.indexOf(mz) - 2 + 12) % 12) + 24) % 12]; // 寅月丑、卯月子、辰月亥……
let tzT = 0, tzX = 0, tzDiff = 0;
for (const d of days) { const f = dayFacts(d); const a = TZ_TONG[f.monthZhi] === f.zhi, b = tzXieji(f.monthZhi) === f.zhi; tzT += +a; tzX += +b; tzDiff += +(a !== b); }
console.log(`天贼\t通书排法 ${tzT} 天；协纪正丑逆行 ${tzX} 天；两法不同的日子 ${tzDiff} 天（影响动土、上梁、安葬、分家、伐木、裁衣、定磉、拆屋、雕刻、平基）`);
