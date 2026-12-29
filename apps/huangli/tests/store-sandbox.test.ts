import { describe, expect, it } from 'vitest';
import { countsAsMember, huangliActive, openOut, STRIPE_PORTAL } from '../src/services/store';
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
  // TestFlight 和苹果审核员买的都是沙盒，不认就是「买了没开通」；网页测试卡照旧不认。
  it('服务器：苹果沙盒买的算会员，Stripe 测试卡买的不算', async () => {
    const buy = (store: string) => rc({ subscriber: { entitlements: { Huangli_Member: { expires_date: '2026-12-16T00:00:00Z', product_identifier: 'huangli.member.yearly', purchase_date: '2026-12-14T23:00:00Z' } }, subscriptions: { 'huangli.member.yearly': { is_sandbox: true, store } } } });
    expect(await huangliOf('u', 'sk', buy('app_store'), NOW)).toMatchObject({ member: true, source: 'huangli', plan: 'yearly' });
    expect((await huangliOf('u', 'sk', buy('stripe'), NOW)).member).toBe(false);
  });
  it('网页：有效权益里认 Huangli_Member，不认梅花易数的 member', () => {
    expect(huangliActive({ Huangli_Member: 1, member: 2 })).toEqual([1]);
    expect(huangliActive({ member: 2 })).toEqual([]);
  });
});

// 创始人 2026-12-15：「管理订阅」点了打不开（直接接 Stripe 时 RevenueCat 不给地址），退回 Stripe 客户订阅管理页。
describe('管理订阅打开 Stripe 页面', () => {
  it('有 Stripe 客户订阅管理页地址', () => expect(STRIPE_PORTAL).toMatch(/^https:\/\/billing\.stripe\.com\/p\/login\//));
  it('新窗口开成了就不动本页；被拦了就在本页打开', () => {
    const assign = vi.fn();
    const loc = window.location;
    Object.defineProperty(window, 'location', { configurable: true, value: { ...loc, assign } });
    try {
      const w = { opener: {} };
      const open = vi.spyOn(window, 'open').mockReturnValueOnce(w as unknown as Window).mockReturnValueOnce(null);
      openOut('https://x.test/a');
      expect(w.opener).toBeNull();
      expect(assign).not.toHaveBeenCalled();
      openOut('https://x.test/b');
      expect(assign).toHaveBeenCalledWith('https://x.test/b');
      open.mockRestore();
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: loc });
    }
  });
});
