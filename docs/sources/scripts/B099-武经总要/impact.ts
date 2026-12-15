/**
 * 《武经总要》part_4（待定编号）规则候选影响天数：用现行规则集（apps/huangli/server，1.29.0）逐日实算，2025-01-01—2028-12-31。
 * 只读调用，不改 App。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . docs/sources/scripts/B099-武经总要/impact.ts
 * WJ-1 反支日每六日一见（现行 isFanZhi 只取首日；只用于「上书陈情」extraJi）：多出的日子若专项原非「忌」→ 改「忌」，看专项与综合各变几天；
 * WJ-2 四六穷日（农历初四、十九、二十八）、WJ-3 天乙绝气（农历月序＋5 日）：本书只说「不可出军」；假如拿来给「出行远行」当忌，专项与综合各变几天；
 * WJ-4 月将按本书「中气后 N 日太阳入宫」换将（现行中气当天换）：两种月将不同的天数（只影响时辰参考，日子等级不变）。
 */
import { dayFacts, judge, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (t: number) => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(ymd(t));
let fail = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fail++; };
const facts = days.map((d) => dayFacts(d));
ok(days.length === 1461, `逐日 ${days.length} 天`);

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const shuoZhi = (f: DayFacts) => dayFacts(ymd(Date.parse(`${f.date}T00:00:00Z`) - (f.lunarDay - 1) * 864e5)).zhi;
const firstFz = (f: DayFacts) => 6 - Math.floor(ZHI.indexOf(shuoZhi(f)) / 2);
const curFz = (f: DayFacts) => f.lunarDay === firstFz(f); // 与 yuxiaji.ts isFanZhi 同
const wjFz = (f: DayFacts) => f.lunarDay >= firstFz(f) && (f.lunarDay - firstFz(f)) % 6 === 0;

/** 假如这些日子专项改「忌」：专项、综合各变几天，并列出综合变了的日子。 */
function asJi(ev: EventId, ds: DayFacts[]) {
  let lv = 0, tier = 0; const changed: string[] = [];
  for (const f of ds) {
    const j = judge(ev, f.date, undefined, f);
    if (j.level === '忌') continue;
    lv++;
    const a = zongheOf(f.date, ev, j.level, f).tier, b = zongheOf(f.date, ev, '忌', f).tier;
    if (a !== b) { tier++; changed.push(`${f.date}(${f.ganzhi} ${a}→${b})`); }
  }
  return { lv, tier, changed };
}

console.log('WJ-1 反支日每六日一见 → 上书陈情（shangshu）');
const cur = facts.filter(curFz), wj = facts.filter(wjFz), extra = wj.filter((f) => !curFz(f));
ok(cur.every(wjFz), `现行反支 ${cur.length} 天全在本书反支 ${wj.length} 天之内；多出 ${extra.length} 天`);
// 与 judge 互核：现行反支日 judge 的 ji 里有「反支日」
ok(cur.every((f) => judge('shangshu', f.date, undefined, f).ji.some((x) => x.startsWith('反支日'))), '现行反支日 judge(shangshu) 均带「反支日」忌，推法与 isFanZhi 一致');
const r1 = asJi('shangshu', extra);
console.log(`  多出的 ${extra.length} 天里专项原非忌 ${r1.lv} 天（将改忌）；综合等级变 ${r1.tier} 天：${r1.changed.join('、')}`);

for (const [id, name, pred] of [
  ['WJ-2', '四六穷日', (f: DayFacts) => [4, 19, 28].includes(f.lunarDay)],
  ['WJ-3', '天乙绝气日', (f: DayFacts) => f.lunarDay === Math.abs(f.lunarMonth) + 5],
] as [string, string, (f: DayFacts) => boolean][]) {
  const ds = facts.filter(pred);
  const r = asJi('chuxing', ds);
  console.log(`${id} ${name} ${ds.length} 天 → 假如给出行远行（chuxing）当忌：专项变 ${r.lv} 天，综合变 ${r.tier} 天`);
}

console.log('WJ-4 月将：本书中气后 N 日入宫 vs 现行中气当日换将');
const LAG: Record<string, number> = { 雨水: 2, 春分: 3, 谷雨: 5, 小满: 5, 夏至: 6, 大暑: 3, 处暑: 7, 秋分: 8, 霜降: 10, 小雪: 8, 冬至: 4, 大寒: 1 };
const zq = facts.filter((f) => f.jieqi in LAG);
ok(zq.length === 48, `四年中气 ${zq.length} 个`);
const diff = new Set<string>();
for (const f of zq) for (let i = 0; i < LAG[f.jieqi]; i++) diff.add(ymd(Date.parse(`${f.date}T00:00:00Z`) + i * 864e5));
const inRange = [...diff].filter((d) => d >= days[0] && d <= days.at(-1)!);
console.log(`  月将不同（含中气当天）${inRange.length} 天；每年 ${Object.values(LAG).reduce((a, b) => a + b, 0)} 天`);

console.log(fail ? `共 ${fail} 项不合` : '全部相合');
process.exitCode = fail ? 1 : 0;
