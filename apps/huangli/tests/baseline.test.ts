/**
 * 迁移基线：新仓库的推算与 Wengua_Meihua@1549c7c 逐日一致（2025–2028 每个用事每一天的等级、婚嫁三对生肖、
 * 撕页与月历）。有意修正旧算法时，这里会失败：先在 docs/rules/CHANGES.md 记录变化的样例、依据和新版本号，
 * 再用 MAKE_BASELINE=1 重做基线（见 tests/make-baseline.test.ts），不要直接改断言。
 */
import base from './fixtures/baseline-meihua-1549c7c.json';
import { EVENT_LIST, type EventId } from '../src/domain/almanacShared';
import { eventMonth, leafOf, monthCells } from '../server/almanac';

const code = (l: string) => (l === '上吉' ? 'S' : l === '吉' ? 'Y' : 'X');
const months = Object.keys(base.events.banjia);

describe('与原问卦 App 基线一致（yuxiaji-compat@1.0.0）', () => {
  it('covers 2025-01 … 2028-12 for all 13 single events and 3 couples', () => {
    expect(months).toHaveLength(48);
    expect(Object.keys(base.events)).toHaveLength(13);
  });

  for (const e of EVENT_LIST) {
    if (e.id === 'jiaqu') continue;
    it(`${e.label}: every day's level`, () => {
      const want = (base.events as Record<string, Record<string, string>>)[e.id];
      for (const mo of months) expect(eventMonth(mo, e.id as EventId).days.map((d) => code(d.level)).join(''), `${e.id} ${mo}`).toBe(want[mo]);
    });
  }

  it('婚嫁: three couples, every day', () => {
    for (const [pair, byMonth] of Object.entries(base.jiaqu)) {
      const couple = { bride: [...pair][0], groom: [...pair][1] };
      for (const mo of months) expect(eventMonth(mo, 'jiaqu', couple).days.map((d) => code(d.level)).join(''), `${pair} ${mo}`).toBe((byMonth as Record<string, string>)[mo]);
    }
  });

  it('撕页与月历 are unchanged', () => {
    for (const leaf of base.leaves) expect(leafOf(leaf.date)).toEqual(leaf);
    expect(monthCells('2026-12')).toEqual(base.cells);
  });

  it('旧版实测：2026 年 12 月搬家入宅候选为 5、8、18 日', () => {
    const good = eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌');
    expect(good.map((d) => d.date)).toEqual(['2026-12-05', '2026-12-08', '2026-12-18']);
    expect(good).toEqual(base.banjia2026_12);
  });
});
