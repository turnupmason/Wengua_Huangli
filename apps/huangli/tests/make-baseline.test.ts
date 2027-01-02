/**
 * 生成迁移基线（只在需要重做基线时手动跑：MAKE_BASELINE=1 npx vitest run tests/make-baseline.test.ts）。
 * 输出 tests/fixtures/baseline-<规则集>-<版本>.json；旧版本的基线文件保留不删，供复现。
 * baseline-meihua-1549c7c.json 是 1.0.0（与原问卦 App 逐字相同时）的基线。
 * 每个用事每个月一串字母：S=上吉，Y=吉，X=忌（按日排列，《玉匣记》专项）。
 * 1.13.0 起另存 zonghe（1.14.0 起六票合看，D-0010）／zongheJiaqu：综合等级 A=上吉，B=次吉，P=平，X=凶，Z=大凶。
 * 1.18.0 起另存 hours2026_12：2026-12 每天十二时辰等级（D-0014），today＝「今日」，banjia＝选了搬家入宅；A=大吉，Y=吉，B=次吉，P=平，X=凶，Z=大凶。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EVENT_LIST, RULESET } from '../src/domain/almanacShared';
import { eventMonth, leafOf, monthCells } from '../server/almanac';
import { shichenOf } from '../server/shichen';

const months: string[] = [];
for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) months.push(`${y}-${String(m).padStart(2, '0')}`);
const code = (l: string) => (l === '上吉' ? 'S' : l === '吉' ? 'Y' : 'X');
const zcode = (t?: string) => ({ 上吉: 'A', 次吉: 'B', 平: 'P', 凶: 'X', 大凶: 'Z' } as Record<string, string>)[t ?? ''] ?? '?';
const hcode = (v: string) => ({ 大吉: 'A', 吉: 'Y', 次吉: 'B', 平: 'P', 凶: 'X', 大凶: 'Z' } as Record<string, string>)[v] ?? '?';
/** 2026-12 每天十二时辰等级（1.18.0）。 */
const hoursOfMonth = (event?: 'banjia') =>
  Array.from({ length: 31 }, (_, i) => shichenOf(`2026-12-${String(i + 1).padStart(2, '0')}`, event).hours.map((h) => hcode(h.verdict)).join(''));
const COUPLES = [
  { bride: '子', groom: '寅' },
  { bride: '卯', groom: '酉' },
  { bride: '未', groom: '辰' },
];

it.skipIf(!process.env.MAKE_BASELINE)('writes the baseline', { timeout: 600_000 }, () => {
  const events: Record<string, Record<string, string>> = {};
  const zonghe: Record<string, Record<string, string>> = {};
  for (const e of EVENT_LIST) {
    if (e.id === 'jiaqu') continue;
    const ms = months.map((mo) => [mo, eventMonth(mo, e.id).days] as const);
    events[e.id] = Object.fromEntries(ms.map(([mo, ds]) => [mo, ds.map((d) => code(d.level)).join('')]));
    zonghe[e.id] = Object.fromEntries(ms.map(([mo, ds]) => [mo, ds.map((d) => zcode(d.zonghe?.tier)).join('')]));
  }
  const jiaqu: Record<string, Record<string, string>> = {};
  const zongheJiaqu: Record<string, Record<string, string>> = {};
  for (const c of COUPLES) {
    const ms = months.map((mo) => [mo, eventMonth(mo, 'jiaqu', c).days] as const);
    jiaqu[c.bride + c.groom] = Object.fromEntries(ms.map(([mo, ds]) => [mo, ds.map((d) => code(d.level)).join('')]));
    zongheJiaqu[c.bride + c.groom] = Object.fromEntries(ms.map(([mo, ds]) => [mo, ds.map((d) => zcode(d.zonghe?.tier)).join('')]));
  }
  const leaves = ['2026-12-03', '2026-12-05', '2026-12-31', '2027-01-01', '2027-02-06', '2028-05-26'].map((d) => ({ ...leafOf(d), wu: undefined })); // 物候一句是显示，不进基线
  const cells = monthCells('2026-12');
  const banjia = eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌');
  writeFileSync(
    resolve(process.cwd(), `tests/fixtures/baseline-${RULESET.id}-${RULESET.version}.json`),
    JSON.stringify({ source: `Wengua_Huangli apps/huangli/server/{yuxiaji,almanac}.ts, ${RULESET.id}@${RULESET.version}`, ruleset: `${RULESET.id}@${RULESET.version}`, months: [months[0], months.at(-1)], events, jiaqu, zonghe, zongheJiaqu, leaves, cells, banjia2026_12: banjia, hours2026_12: { today: hoursOfMonth(), banjia: hoursOfMonth('banjia') } }, null, 1),
  );
});
