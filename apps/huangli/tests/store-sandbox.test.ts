import { describe, expect, it } from 'vitest';
import { countsAsMember, huangliActive } from '../src/services/store';
import { huangliOf } from '../server/almanac';

// 创始人 2026-12-15：正式网站点「恢复购买」说「已恢复会员」，服务器却仍是免费——12-07 测试卡（沙盒）买的被网页算成会员。
describe('恢复购买与服务器同一口径', () => {
  it('正式网站：测试卡买的不算，真买的算', () => {
    expect(countsAsMember({ isSandbox: true }, false)).toBe(false);
    expect(countsAsMember({ isSandbox: false }, false)).toBe(true);
    expect(countsAsMember(undefined, false)).toBe(false);
  });
  it('开发服务器：测试卡买的也算', () => {
    expect(countsAsMember({ isSandbox: true }, true)).toBe(true);
  });
});

// 创始人 2026-12-15：后台权益建成 Huangli_Member（大写），付了款服务器仍说免费。
describe('权益名不分大小写', () => {
  const NOW = Date.parse('2026-12-15T00:00:00Z');
  const rc = (body: object) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;
  it('服务器：Huangli_Member 有效即是会员；沙盒那个不算，取真买的', async () => {
    const live = { expires_date: '2026-12-21T00:00:00Z', product_identifier: 'price_live', purchase_date: '2026-12-14T00:00:00Z' };
    expect((await huangliOf('u', 'sk', rc({ subscriber: { entitlements: { Huangli_Member: live } } }), NOW)).member).toBe(true);
    const sandbox = { expires_date: '2027-01-07T00:00:00Z', product_identifier: 'price_test', purchase_date: '2026-12-07T00:00:00Z' };
    const both = { subscriber: { entitlements: { huangli_member: sandbox, Huangli_Member: live }, subscriptions: { price_test: { is_sandbox: true }, price_live: {} } } };
    expect(await huangliOf('u', 'sk', rc(both), NOW)).toEqual({ member: true, source: 'huangli', plan: 'monthly', until: '2026-12-21T00:00:00Z' });
    expect((await huangliOf('u', 'sk', rc({ subscriber: { entitlements: { member: live } } }), NOW)).member).toBe(false);
  });
  it('网页：有效权益里认 Huangli_Member，不认梅花易数的 member', () => {
    expect(huangliActive({ Huangli_Member: 1, member: 2 })).toEqual([1]);
    expect(huangliActive({ member: 2 })).toEqual([]);
  });
});
