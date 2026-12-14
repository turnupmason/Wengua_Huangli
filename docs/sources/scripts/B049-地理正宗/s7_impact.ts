/**
 * B049《地理正宗》上冊 S7：与现行规则集（apps/huangli/server，1.29.0）逐条比对的影响天数实算。只算，不改 App。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root apps/huangli docs/sources/scripts/B049-地理正宗/s7_impact.ts
 * 口径：2025-01-01～2028-12-31 共 1461 天；日柱、月柱、年柱取 server/yuxiaji.ts dayFacts（立春换年、交节换月）。
 * 「坐山×日」口径：24 山 × 1461 天 = 35064（只在填了坐山、且是山重类或葬事时用到）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。结果抄入 docs/rules/candidates/B049-buqi.md。
 */
import { dayFacts, judge, nianZibai } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shanNianSha } from '../../../../apps/huangli/server/xiangzhu';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const SHAN24 = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
if (days.length !== 1461) throw new Error('天数不是 1461');
const out: Record<string, unknown> = { days: days.length };

// BQ-01《葬書》「藏神合朔」：下葬之時逢日月交會（朔）為吉——現行安葬類有無朔日加分，逐日算各事等級分布
const ZANG: EventId[] = ['anzang', 'pochou', 'rulian', 'chubin', 'gaizang', 'libei'];
const shuo = days.filter((d) => dayFacts(d).lunarDay === 1);
const tiers: Record<string, Record<string, number>> = {};
for (const ev of ZANG) {
  tiers[ev] = {};
  for (const d of shuo) {
    const f = dayFacts(d);
    const t = zongheOf(d, ev, judge(ev, d, undefined, f).level, f).tier;
    tiers[ev][t] = (tiers[ev][t] ?? 0) + 1;
  }
}
out['朔日天數'] = shuo.length;
out['朔日各葬事現行綜合等級'] = tiers;
// 若「升一等」：朔日中現在不是上吉、也不是大凶（否決）的天數＝會變的天數
out['朔日若升一等會變的天數'] = Object.fromEntries(ZANG.map((ev) => [ev, shuo.length - (tiers[ev]['上吉'] ?? 0) - (tiers[ev]['大凶'] ?? 0)]));

// BQ-08／BQ-09：本書斥洪範墓運（年克山家）、納甲（陰府太歲）及一切年月拘忌——現行 shanNianSha 逐「坐山×日」命中數
const hit: Record<string, number> = { 岁破: 0, 坐三煞: 0, 年克山家: 0, 阴府太岁: 0, 任一: 0 };
for (const d of days) {
  const f = dayFacts(d);
  for (const s of SHAN24) {
    const xs = shanNianSha(s, d, f);
    if (xs.length) hit['任一']++;
    for (const k of ['岁破', '坐三煞', '年克山家', '阴府太岁']) if (xs.some((x) => x.startsWith(k))) hit[k]++;
  }
}
out['坐山×日 年家煞命中'] = hit;

// BQ-05：三元九運——現行年紫白（nianZibai）以 1864 甲子為上元；本書無公元起點。核兩者同一三元：2025–2028 應為下元
out['nianZibai 2025–2028'] = [2025, 2026, 2027, 2028].map((y) => `${y}:${nianZibai(y).yuan}${nianZibai(y).star}`);
const yun = (y: number) => { const n = (((y - 1864) % 180) + 180) % 180; return { yuan: '上中下'[Math.floor(n / 60)] + '元', yun: Math.floor(n / 20) + 1 }; };
out['本書三元九運（按通行 1864 起點）2025–2028'] = [2025, 2026, 2027, 2028].map((y) => `${y}:${yun(y).yuan}${yun(y).yun}運`);
if (![2025, 2026, 2027, 2028].every((y) => nianZibai(y).yuan === yun(y).yuan)) throw new Error('年紫白與元運三元不一致');

console.log(JSON.stringify(out, null, 1));
