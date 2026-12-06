/**
 * 基线回归。
 * 1. 现行规则集（yuxiaji-compat@1.1.0）与自己的基线逐日一致：2025–2028 每个用事每一天的等级、婚嫁三对生肖、撕页与月历。
 * 2. 与 1.0.0（= 原问卦 App，Wengua_Meihua@1549c7c）相比，每一个变了的日子都必须能由 1.1.0 的两条改动解释：
 *    ① 交节当天按新月建（只影响「节」那一天，以及立春当天的年干支）；
 *    ② 「壬成」认作「壬戌」（只影响搬家入宅的壬戌日）。
 *    出现解释不了的变化，测试失败。有意修正规则时，先按 docs/rules/RULE_PROCESS.md 升版本、记 CHANGES.md，
 *    再用 MAKE_BASELINE=1 重做新版本基线（旧基线保留），不要直接改断言。
 */
import base from './fixtures/baseline-yuxiaji-compat-1.1.0.json';
import old from './fixtures/baseline-meihua-1549c7c.json';
import { EVENT_LIST, RULESET, type EventId } from '../src/domain/almanacShared';
import { eventMonth, leafOf, monthCells } from '../server/almanac';
import { dayFacts } from '../server/yuxiaji';

const code = (l: string) => (l === '上吉' ? 'S' : l === '吉' ? 'Y' : 'X');
const months = Object.keys(base.events.banjia);
/** 十二「节」：交节即换月建。 */
const JIE = new Set(['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒']);

describe(`现行规则集 ${RULESET.id}@${RULESET.version} 与其基线一致`, () => {
  it('基线文件对应现行版本', () => {
    expect(base.ruleset).toBe(`${RULESET.id}@${RULESET.version}`);
    expect(months).toHaveLength(48);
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
  it('撕页与月历', () => {
    for (const leaf of base.leaves) expect(leafOf(leaf.date)).toEqual(leaf);
    expect(monthCells('2026-12')).toEqual(base.cells);
  });
  it('2026 年 12 月搬家入宅候选仍为 5、8、18 日', () => {
    expect(eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌').map((d) => d.date)).toEqual(['2026-12-05', '2026-12-08', '2026-12-18']);
  });
});

describe('相对 1.0.0（原问卦 App）的变化全部可解释', () => {
  type Change = { event: string; date: string; from: string; to: string; why: string };
  const changes: Change[] = [];
  const explain = (event: string, date: string): string | null => {
    const f = dayFacts(date);
    if (JIE.has(f.jieqi)) return `交节日（${f.jieqi}）按新月建`;
    if (event === 'banjia' && f.ganzhi === '壬戌') return '壬成认作壬戌';
    return null;
  };
  const collect = (event: string, want: Record<string, string>, was: Record<string, string>) => {
    for (const mo of months) {
      const a = was[mo];
      const b = want[mo];
      for (let i = 0; i < b.length; i++)
        if (a[i] !== b[i]) {
          const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
          changes.push({ event, date, from: a[i], to: b[i], why: explain(event.split(':')[0], date) ?? '未解释' });
        }
    }
  };
  for (const id of Object.keys(base.events)) collect(id, (base.events as Record<string, Record<string, string>>)[id], (old.events as Record<string, Record<string, string>>)[id]);
  for (const pair of Object.keys(base.jiaqu)) collect(`jiaqu:${pair}`, (base.jiaqu as Record<string, Record<string, string>>)[pair], (old.jiaqu as Record<string, Record<string, string>>)[pair]);

  it('每一个变化都由 1.1.0 的两条改动解释', () => {
    expect(changes.filter((c) => c.why === '未解释')).toEqual([]);
    expect(changes.length).toBeGreaterThan(0);
  });
  it('壬戌日搬家入宅：2027-02-12、2027-08-11 由「不在表内」变为可选', () => {
    const qx = changes.filter((c) => c.why === '壬成认作壬戌');
    expect(qx.map((c) => c.date)).toEqual(expect.arrayContaining(['2027-02-12', '2027-08-11']));
    for (const c of qx) expect(c.from).toBe('X');
  });
  it('2026-12-07 大雪当天：月建由亥改为子，与建除一致', () => {
    const f = dayFacts('2026-12-07');
    expect(f.monthZhi).toBe('子');
    expect(f.jianchu).toBe('平');
    expect(dayFacts('2027-02-04').yearGan + dayFacts('2027-02-04').yearZhi).toBe('丁未'); // 立春当天即新年
  });
});
