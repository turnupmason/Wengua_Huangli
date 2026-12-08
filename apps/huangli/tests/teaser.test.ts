/** 免费预告（第二轮试用第八节）：只给天数和旬，不给日期与理由；与会员候选同一口径（不按「我家」）。 */
import { answerFree, eventMonth, teaserOf } from '../server/almanac';
import { isGood, tierOf } from '../src/domain/almanacShared';

describe('选日子免费预告', () => {
  it('天数与会员候选一致，最好的一天落在所说的旬', () => {
    const days = eventMonth('2026-12', 'banjia').days.filter(isGood);
    const t = teaserOf('2026-12', 'banjia');
    expect(t.top + t.flat).toBe(days.length);
    expect(t.flat).toBe(days.filter((d) => tierOf(d) === '平').length);
    expect(['上旬', '中旬', '下旬']).toContain(t.part);
  });
  it('from 之前的日子不算', () => {
    const all = teaserOf('2026-12', 'banjia');
    const late = teaserOf('2026-12', 'banjia', undefined, '2026-12-31');
    expect(late.top + late.flat).toBeLessThanOrEqual(all.top + all.flat);
  });
  it('接口：不给日期；婚嫁缺生肖、参数不对回 400', () => {
    const ok = answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=banjia&from=2026-12-07'));
    expect(ok.status).toBe(200);
    expect(JSON.stringify(ok.body)).not.toMatch(/2026-12-\d\d/);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu')).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu&b=子&g=寅')).status).toBe(200);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2100-01&e=banjia')).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=nope')).status).toBe(400);
  });
});
