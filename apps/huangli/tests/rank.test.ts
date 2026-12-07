/** 最吉、最凶与理由：按综合评级（1.13.0 起；1.14.0 六票合看，D-0010）挑排第一、排最后的日子。日期为 2026-12 实算。 */
import { eventMonth } from '../server/almanac';
import { bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { EVENT_LIST, compareZonghe, isGood } from '../src/domain/almanacShared';

describe('最吉、最凶（诸书综合）', () => {
  it('出行：最吉 18 日（六票都说宜）；最凶 31 日（五票说忌，董公未点名出行不计；协纪诸事不宜）', () => {
    const r = rankMonth(eventMonth('2026-12', 'chuxing').days);
    expect(r.best.map((d) => d.date)).toEqual(['2026-12-18']);
    expect(bestWhy(r.best[0])).toBe('综合判为「上吉」。参与比较的 6 部古书都说可以。《协纪辨方书》记今天有吉神 12 个、凶神 3 个，吉神多；按传统的黄道黑道算，今天是黑道日（不太吉利）；这天值日的星宿是牛宿（牛金牛），旧说不吉。');
    expect(r.worst.map((d) => d.date)).toEqual(['2026-12-31']);
    expect(worstWhy(r.worst[0])).toMatch(/^综合判为「大凶」。参与比较的 5 部古书都说不宜。《协纪辨方书》写明今天「诸事不宜」；/);
    expect(worstWhy(r.worst[0])).toContain('《玉匣记》说不宜的原因：今天是月忌日（每月初五、十四、二十三），旧说诸事不宜。');
    expect(r.behind[0]).toEqual({ date: '2026-12-17', why: '同为上吉，但说可以的古书比它少、说不宜的比它多' });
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
