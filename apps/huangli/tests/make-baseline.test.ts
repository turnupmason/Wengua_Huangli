/**
 * 生成迁移基线（只在需要重做基线时手动跑：MAKE_BASELINE=1 npx vitest run tests/make-baseline.test.ts）。
 * 输出 tests/fixtures/baseline-<规则集>-<版本>.json；旧版本的基线文件保留不删，供复现。
 * baseline-meihua-1549c7c.json 是 1.0.0（与原问卦 App 逐字相同时）的基线。
 * 每个用事每个月一串字母：S=上吉，Y=吉，X=忌（按日排列）。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EVENT_LIST, RULESET } from '../src/domain/almanacShared';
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
    resolve(process.cwd(), `tests/fixtures/baseline-${RULESET.id}-${RULESET.version}.json`),
    JSON.stringify({ source: `Wengua_Huangli apps/huangli/server/{yuxiaji,almanac}.ts, ${RULESET.id}@${RULESET.version}`, ruleset: `${RULESET.id}@${RULESET.version}`, months: [months[0], months.at(-1)], events, jiaqu, leaves, cells, banjia2026_12: banjia }, null, 1),
  );
});
