/** 最吉、最凶与理由：按综合评级（1.13.0，五家合看）挑排第一、排最后的日子。日期为 2026-12 实算。 */
import { eventMonth } from '../server/almanac';
import { bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { EVENT_LIST, compareZonghe, isGood } from '../src/domain/almanacShared';

describe('最吉、最凶（五家综合）', () => {
  it('出行：最吉 18 日（五书都说宜）；最凶 31 日（五书都说忌、协纪诸事不宜）', () => {
    const r = rankMonth(eventMonth('2026-12', 'chuxing').days);
    expect(r.best.map((d) => d.date)).toEqual(['2026-12-18']);
    expect(bestWhy(r.best[0])).toMatch(/^综合上吉；说宜：玉匣记、协纪辨方书、诹吉便览、鳌头通书、臞仙（人和）；说忌：无；/);
    expect(r.worst.map((d) => d.date)).toEqual(['2026-12-31']);
    expect(worstWhy(r.worst[0])).toMatch(/^综合大凶；说宜：无；说忌：玉匣记、协纪辨方书、诹吉便览、鳌头通书、臞仙（天罡）；协纪宜忌等第：下下（诸事不宜）/);
    expect(r.behind[0]).toEqual({ date: '2026-12-17', why: '同为上吉，但说宜的书比它少、说忌的书比它多' });
  });
  it('最吉就是综合排序第一（与候选列表同序），最凶是最后', () => {
    const days = eventMonth('2026-12', 'banjia').days;
    const good = days.filter(isGood).sort(compareZonghe);
    const r = rankMonth(days);
    expect(r.best[0].date).toBe(good[0].date);
    const bad = days.filter((d) => !isGood(d)).sort(compareZonghe);
    expect(r.worst.map((d) => d.date)).toContain(bad[bad.length - 1].date);
  });
  it('所有事项（婚嫁带一对生肖）都排得出最吉或最凶，且都有理由', () => {
    for (const e of EVENT_LIST) {
      const r = rankMonth(eventMonth('2026-12', e.id, e.id === 'jiaqu' ? { bride: '子', groom: '午' } : undefined).days);
      expect(r.best.length + r.worst.length).toBeGreaterThan(0);
      for (const d of r.best) expect(bestWhy(d)).toMatch(/^综合/);
      for (const d of r.worst) expect(worstWhy(d)).toMatch(/^综合/);
    }
  });
});
