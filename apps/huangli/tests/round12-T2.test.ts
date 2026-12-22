// D-0042 30 天验收第二次，T 组：不用页面就能核的几条。
import { describe, expect, it } from 'vitest';
import { nearBest, nearSay } from '../src/domain/nearBest';

const day = (d: string) => `${Number(d.slice(8))}日`;
describe('L02-D：哪天理发只有一个答案', () => {
  it('最近一天和更好的一天写在一起；等级一样时，按本人生日不用缓的那天更好', () => {
    const xs = [['2027-01-22', '凶'], ['2027-01-23', '次吉'], ['2027-01-25', '平'], ['2027-01-26', '上吉']].map(([d, tier]) => ({ d, tier }));
    expect(nearSay(nearBest(xs)!, day)).toBe('最近 23日，更好的 26日');
    expect(nearSay(nearBest(xs.slice(2))!, day)).toBe('26日');
    expect(nearBest([{ d: '2026-12-27', tier: '上吉', slow: true }, { d: '2026-12-28', tier: '次吉' }, { d: '2026-12-30', tier: '上吉' }])).toMatchObject({ d: '2026-12-27', best: { d: '2026-12-30' } });
    expect(nearBest([{ d: '2026-12-27', tier: '上吉' }, { d: '2026-12-30', tier: '上吉', slow: true }])!.best).toBeUndefined();
    expect(nearBest([{ d: '2027-01-05', tier: '上吉', none: true }])).toBeNull();
  });
});
