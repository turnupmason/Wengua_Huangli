/**
 * B047《御定奇门宝鉴》S7：与现行择时、建除判定逐日实算对照（2025-01-01 至 2028-12-31），不改 apps/huangli。
 * 由 b047_s7_run.mjs 打包：打包时把 server/shichen.ts 换成「加了 globalThis.__B047 开关」的副本（只在内存里改，不写文件），
 * 开关关时与现行逐字同；开关开时按本书说法改一项，逐日逐时比较十二时辰综合等级。
 *   v1 五不遇一日一时（越过戌亥：己日不取乙亥、庚日不取丙戌，段 90、213）
 *   v2 贵人冬至后用阳贵、夏至后用阴贵（段 112–113），代替现行昼夜两贵都取
 *   v3 时干入墓（释义改正本：戊辰、壬辰、己未、癸未、辛丑，段 92）作《协纪》一栏的忌
 *   v4 天网（六癸时，段 105）作《协纪》一栏的忌
 *   v5 天辅时（六甲时，段 102）作《协纪》一栏的宜
 *   v6 五合时（时干与日干相合，段 102）作《协纪》一栏的宜
 * AI 编写；创始人 2026-12-06 授权默认审定。
 */
import { shichenOf } from '../../../../apps/huangli/server/shichen';
import { dayFacts } from '../../../../apps/huangli/server/yuxiaji';

const G = globalThis as unknown as { __B047?: Record<string, boolean> };
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JC = '建除满平定执破危成收开闭';
const out: Record<string, unknown> = { range: '2025-01-01..2028-12-31', days: days.length };

// 一致项：释直辰（段 118）建除随月建：月建之支日为建
let jcBad = 0;
for (const d of days) {
  const f = dayFacts(d) as unknown as { zhi: string; monthZhi: string; jianchu: string };
  if (JC[(ZHI.indexOf(f.zhi) - ZHI.indexOf(f.monthZhi) + 12) % 12] !== f.jianchu) jcBad++;
}
out['建除（段 118）与现行不合天数'] = jcBad;
// 五不遇：现行每天几个时辰、本书每天一个
let wbyMore = 0;
for (const d of days) if ('己庚'.includes((dayFacts(d) as unknown as { gan: string }).gan)) wbyMore++;
out['己日庚日天数（现行比本书多一个五不遇时辰）'] = wbyMore;

const EVENTS: (string | undefined)[] = [undefined, 'jiaqu', 'anzang', 'kaiye'];
const base = new Map<string, string[]>();
for (const ev of EVENTS) for (const d of days) base.set(`${ev}|${d}`, shichenOf(d, ev as never).hours.map((h) => h.verdict));

for (const v of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6']) {
  G.__B047 = { [v]: true };
  const res: Record<string, unknown> = {};
  for (const ev of EVENTS) {
    let dayN = 0, hourN = 0;
    const dir: Record<string, number> = {};
    const sample: string[] = [];
    for (const d of days) {
      const now = shichenOf(d, ev as never).hours.map((h) => h.verdict);
      const was = base.get(`${ev}|${d}`)!;
      let hit = false;
      now.forEach((x, i) => {
        if (x !== was[i]) {
          hit = true; hourN++;
          const k = `${was[i]}→${x}`; dir[k] = (dir[k] ?? 0) + 1;
          if (sample.length < 4) sample.push(`${d} ${(dayFacts(d) as unknown as { ganzhi: string }).ganzhi}日${ZHI[i]}时 ${k}`);
        }
      });
      if (hit) dayN++;
    }
    res[ev ?? '不选事'] = { 天数: dayN, 时辰数: hourN, 变化: dir, 例: sample };
  }
  out[v] = res;
}
G.__B047 = {};
console.log(JSON.stringify(out, null, 1));
