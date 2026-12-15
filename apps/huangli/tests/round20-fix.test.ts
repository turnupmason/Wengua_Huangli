import { describe, expect, it } from 'vitest';
import { teaserOf } from '../server/almanac';
import { SANNIANG_DAYS } from '../src/domain/almanacShared';

const months = Array.from({ length: 24 }, (_, i) => `${2027 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);

describe('D-0025 第 22 点：免费预告最好的一天也说三娘煞', () => {
  it('订婚定亲：最好的一天逢三娘煞的月份给出农历日，其余月份不给', () => {
    let hit = 0;
    for (const m of months) {
      const t = teaserOf(m, 'dinghun');
      if (!t.best) continue;
      if (t.best.sn) {
        hit++;
        expect(SANNIANG_DAYS).toContain(t.best.sn);
      }
    }
    expect(hit).toBeGreaterThan(0);
  });
  it('不是婚嫁的事不给', () => {
    for (const m of months) expect(teaserOf(m, 'banjia').best?.sn).toBeUndefined();
  });
});
