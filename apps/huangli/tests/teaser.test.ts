/** 免费预告（第二轮试用第八节）：天数、旬与最好那一天的日期等级（第三轮 D-03），不给理由；与会员候选同一口径。 */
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
  it('接口：只给最好那一天的日期与等级（第三轮 D-03），不给理由；婚嫁缺生肖、参数不对回 400', () => {
    const ok = answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=banjia&from=2026-12-07'));
    expect(ok.status).toBe(200);
    expect(JSON.stringify(ok.body).match(/2026-12-\d\d/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(Object.keys((ok.body as { best?: object }).best ?? {}).sort()).toEqual(['date', 'tier', 'ties']);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu')).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu&b=子&g=寅')).status).toBe(200);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2100-01&e=banjia')).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=nope')).status).toBe(400);
  });
});
