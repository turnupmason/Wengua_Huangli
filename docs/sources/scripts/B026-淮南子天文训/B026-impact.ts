/**
 * B026《淮南子·天文训》规则候选影响天数：用现行规则集（apps/huangli/server，1.29.0）逐日实算，2025-01-01—2028-12-31。
 * 只读调用，不改 App。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . docs/sources/scripts/B026-淮南子天文训/B026-impact.ts
 * 1 buqi-1／-2：冬至、夏至当日（f.jieqi）逐日列出相关各事现行《玉匣记》专项等级与综合等级，数专项可用（上吉／吉）与综合上吉／次吉（候选页会推荐）的天数；
 * 2 buqi-3／-4：太阴厌日（日支＝年支，立春换年）、困日（伐日：日支克日干）天数，与 B026-check.py 第六节的独立推法互核。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const pad = (n: number) => String(n).padStart(2, '0');
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
  const d = new Date(t);
  days.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`);
}
let fail = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fail++; };

const facts = days.map((d) => dayFacts(d));
ok(days.length === 1461, `逐日 ${days.length} 天`);

console.log('一、buqi-1／-2 冬至、夏至当日');
const CASES: [string, string, EventId[]][] = [
  ['buqi-1', '冬至', ['chuanjing', 'dongtu', 'pingji']],
  ['buqi-2', '夏至', ['pingji', 'gaiwu', 'shangliang']],
];
for (const [id, qi, evs] of CASES) {
  const ds = facts.filter((f) => f.jieqi === qi);
  ok(ds.length === 4, `${id} ${qi} ${ds.length} 天：${ds.map((f) => f.date).join('、')}`);
  for (const ev of evs) {
    const rows = ds.map((f) => {
      const j = judge(ev, f.date, undefined, f);
      const z = zongheOf(f.date, ev, j.level, f);
      return { d: f.date, gz: f.ganzhi, lv: j.level, tier: z.tier };
    });
    const usable = rows.filter((r) => r.lv !== '忌').length;
    const good = rows.filter((r) => r.tier === '上吉' || r.tier === '次吉').length;
    console.log(`  · ${ev}：${rows.map((r) => `${r.d} ${r.gz} 专项${r.lv}／综合${r.tier}`).join('；')}——专项可用 ${usable} 天，综合上吉／次吉 ${good} 天`);
  }
}

console.log('二、buqi-3／-4 与 B026-check.py 第六节互核');
const ZHI = '子丑寅卯辰巳午未申酉戌亥', GAN = '甲乙丙丁戊己庚辛壬癸';
const WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
ok(GAN.includes(facts[0].ganzhi[0]) && ZHI.includes(facts[0].zhi), '干支取自 lunar-javascript');
const yan = facts.filter((f) => f.zhi === f.yearZhi).length;
const fa = facts.filter((f) => KE[WX[f.zhi]] === WX[f.ganzhi[0]]).length;
ok(yan === 121, `太阴厌日（日支＝年支）${yan} 天（check.py 121）`);
ok(fa === 297, `困日（伐日，支克干）${fa} 天（check.py 297）`);

console.log(fail ? `\n结果：${fail} 项不合` : '\n结果：全部通过');
process.exit(fail ? 1 : 0);
