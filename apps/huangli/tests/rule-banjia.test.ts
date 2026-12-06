/**
 * 录入范例：规则 R-YXJ-RUZHAI-001「入宅移居吉日」（docs/rules/R-YXJ-RUZHAI-001.md）。
 * 条件：日干支在表内；非破日；不犯百事忌（杨公忌、月忌、十恶大败、四离四绝、月破）；九星不值所害「移徙／入宅」之星。
 * 正例、反例、边界例都用实算日期，结果与 Wengua_Meihua@1549c7c 基线一致。
 */
import { dayFacts, judge, jiuxing } from '../server/yuxiaji';

describe('R-YXJ-RUZHAI-001 入宅移居吉日', () => {
  it('正例：2026-12-05 癸丑，在表内，九星直星，上吉', () => {
    const j = judge('banjia', '2026-12-05');
    expect(j.facts.ganzhi).toBe('癸丑');
    expect(j.level).toBe('上吉');
    expect(j.reasons).toEqual(['癸丑日在《入宅移居吉日》之列', '九星值直星，能解诸凶']);
  });
  it('正例：2026-12-08 丙辰，在表内，九星不害，吉', () => {
    expect(judge('banjia', '2026-12-08').level).toBe('吉');
  });
  it('反例：2026-12-01 己酉，不在表内，又逢杨公忌、月忌', () => {
    const j = judge('banjia', '2026-12-01');
    expect(j.level).toBe('忌');
    expect(j.ji[0]).toBe('己酉日不在《入宅移居吉日》之列');
    expect(j.ji).toContain('杨公忌日');
  });
  it('反例：干支在表内但九星值妖星（害入宅）→ 忌', () => {
    // 找 2026–2027 年里一个干支在表内、九星害入宅的日子
    let hit: string | null = null;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1) && !hit; t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10);
      const j = judge('banjia', d);
      if (j.level === '忌' && !j.ji.some((x) => x.includes('不在《')) && j.ji.length === 1 && j.ji[0].startsWith('九星值')) hit = d;
    }
    expect(hit).not.toBeNull();
    expect(['妖星', '惑星', '禾刀', '卜木', '角己']).toContain(jiuxing(dayFacts(hit!)).star);
  });
  it('边界例：四离日（次日冬至）对入宅生效（liJue）', () => {
    // 2026 年冬至 12-22；12-21 为四离日
    const f = dayFacts('2026-12-21');
    expect(f.siLiJue).toBe('四离日（明日冬至）');
    expect(judge('banjia', '2026-12-21').ji).toContain('四离日（明日冬至）');
  });
  it('边界例（D-0006，1.1.0）：交节当天按新月建，大雪当天 2026-12-07 即算子月', () => {
    expect(dayFacts('2026-12-06').monthZhi).toBe('亥');
    expect(dayFacts('2026-12-07').jieqi).toBe('大雪');
    expect(dayFacts('2026-12-07').monthZhi).toBe('子');
  });
  it('「壬成」认作「壬戌」（1.1.0）：壬戌日在表内；2027-02-12 壬戌可选', () => {
    const j = judge('banjia', '2027-02-12');
    expect(j.facts.ganzhi).toBe('壬戌');
    expect(j.reasons[0]).toBe('壬戌日在《入宅移居吉日》之列');
    expect(j.level).not.toBe('忌');
  });
});
