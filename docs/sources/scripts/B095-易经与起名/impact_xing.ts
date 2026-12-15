/**
 * B095 S7 候选第 3 条影响天数：本书三刑「丑刑戌」（p044）——新人一方属狗、遇丑日，本书算刑，
 * 现行 1.29.0（server/yuxiaji.ts SANXING／coupleChecks、xingOf）不算刑（只在专项提醒里并列两说）。
 * 逐日跑现行 eventMonth（婚嫁 jiaqu、订婚 dinghun；只填一方属狗，另一方不填），数 2025–2028 年丑日里
 * 现行综合等级不是凶、大凶的天数——照本书改成「刑新人不选」后这些天都会变凶。只算，不改 App。
 * 运行（仓库根；要 vite.config 的 jsonl 插件）：apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts --root . docs/sources/scripts/B095-易经与起名/impact_xing.ts
 * 2026-12-14 结果（规则集 1.29.0）：婚嫁 新娘属狗 8 天、新郎属狗 16 天；订婚 女方属狗 21 天、男方属狗 21 天（丑日各 122 天）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { eventMonth } from '../../../../apps/huangli/server/almanac';
import type { Couple, EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const cases: [EventId, string, Couple][] = [
  ['jiaqu', '新娘属狗', { bride: '戌' }],
  ['jiaqu', '新郎属狗', { groom: '戌' }],
  ['dinghun', '女方属狗', { bride: '戌' }],
  ['dinghun', '男方属狗', { groom: '戌' }],
];
for (const [ev, label, c] of cases) {
  let chou = 0, hit = 0;
  const tiers: Record<string, number> = {};
  for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) {
    const ans = eventMonth(`${y}-${String(m).padStart(2, '0')}`, ev, c);
    for (const d of ans.days) {
      if (!d.ganzhi.endsWith('丑')) continue;
      chou++;
      const t = d.zonghe?.tier ?? d.level;
      tiers[t] = (tiers[t] ?? 0) + 1;
      if (t !== '凶' && t !== '大凶') hit++;
    }
  }
  console.log(`${ev}｜${label}｜丑日 ${chou}｜现行等级 ${JSON.stringify(tiers)}｜照本书会变凶 ${hit} 天`);
}
