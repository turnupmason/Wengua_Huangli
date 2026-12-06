/**
 * 生成迁移基线（只在需要重做基线时手动跑：MAKE_BASELINE=1 npx vitest run tests/make-baseline.test.ts）。
 * 基线来源：server/yuxiaji.ts 与 server/almanac.ts 与 Wengua_Meihua@1549c7c 逐字相同时生成。
 * 每个用事每个月一串字母：S=上吉，Y=吉，X=忌（按日排列）。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { eventMonth, leafOf, monthCells } from '../server/almanac';

const months: string[] = [];
for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) months.push(`${y}-${String(m).padStart(2, '0')}`);
const code = (l: string) => (l === '上吉' ? 'S' : l === '吉' ? 'Y' : 'X');
const COUPLES = [
  { bride: '子', groom: '寅' },
  { bride: '卯', groom: '酉' },
  { bride: '未', groom: '辰' },
];

it.skipIf(!process.env.MAKE_BASELINE)('writes the baseline', () => {
  const events: Record<string, Record<string, string>> = {};
  for (const e of EVENT_LIST) {
    if (e.id === 'jiaqu') continue;
    events[e.id] = Object.fromEntries(months.map((mo) => [mo, eventMonth(mo, e.id).days.map((d) => code(d.level)).join('')]));
  }
  const jiaqu: Record<string, Record<string, string>> = {};
  for (const c of COUPLES) jiaqu[c.bride + c.groom] = Object.fromEntries(months.map((mo) => [mo, eventMonth(mo, 'jiaqu', c).days.map((d) => code(d.level)).join('')]));
  const leaves = ['2026-12-03', '2026-12-05', '2026-12-31', '2027-01-01', '2027-02-06', '2028-05-26'].map(leafOf);
  const cells = monthCells('2026-12');
  const banjia = eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌');
  writeFileSync(
    resolve(process.cwd(), 'tests/fixtures/baseline-meihua-1549c7c.json'),
    JSON.stringify({ source: 'turnupmason/Wengua_Meihua@1549c7c13343c647136972716e0af8f31c414525 apps/mobile/server/{yuxiaji,almanac}.ts', ruleset: 'yuxiaji-compat@1.0.0', months: [months[0], months.at(-1)], events, jiaqu, leaves, cells, banjia2026_12: banjia }, null, 1),
  );
});
