// 只走本地 SDK 替身。没有密钥，不请求收银台或真实订单。
import { purchaseProvider as shop, STRIPE_PORTAL } from '../src/services/store';

const rc = vi.hoisted(() => ({
  getAppUserId: () => 'demo',
  getOfferings: vi.fn(),
  getCustomerInfo: vi.fn(),
  purchase: vi.fn(),
}));
const me = vi.hoisted(() => ({ id: 'demo', email: 'demo@example.test' }));
vi.mock('../src/services/cloud', async (orig) => ({
  ...(await orig<object>()),
  CLOUD: { revenueCatWebKey: 'demo' }, webStoreReady: () => true, accountsReady: () => true,
  supabase: async () => ({ auth: { getSession: async () => ({ data: { session: { user: me } } }) } }),
}));
vi.mock('@revenuecat/purchases-js', () => ({
  Purchases: { configure: () => rc }, ErrorCode: { UserCancelledError: 1234 },
}));
const monthly = 'huangli.member.monthly';
const yearly = 'huangli.member.yearly';
const month = { identifier: '$rc_monthly', webBillingProduct: { identifier: 'price_demo', price: { currency: 'CNY', formattedPrice: '¥28' }, freeTrialPhase: { periodDuration: 'P1W' } } };
const year = { identifier: '$rc_annual', rcBillingProduct: { identifier: 'price_demo2', price: { currency: 'CNY', formattedPrice: '¥248' } } };
const other = { availablePackages: [{ ...month, webBillingProduct: { identifier: 'other' } }] };
beforeEach(() => {
  rc.getOfferings.mockResolvedValue({ current: other, all: { Other: other, Huangli: { availablePackages: [month, year] } } });
  rc.getCustomerInfo.mockResolvedValue({ entitlements: { active: {} }, activeSubscriptions: new Set() });
});
afterEach(() => { vi.clearAllMocks(); vi.restoreAllMocks(); });
it('微信账号的假邮箱不交给付款页，由它自己问', async () => {
  await shop.buy(yearly);
  expect(rc.purchase.mock.calls[0][0]).toMatchObject({ customerEmail: 'demo@example.test' });
  me.email = `wx_${'0'.repeat(40)}@wechat.wengualabs.com`;
  try { await shop.buy(yearly); } finally { me.email = 'demo@example.test'; }
  expect(rc.purchase.mock.calls[1][0]).not.toHaveProperty('customerEmail');
});
it('同一次查询提供两个周期的币种和试用天数，购买使用对应的黄历套餐', async () => {
  expect(await shop.offers!()).toEqual({ [monthly]: { currency: 'CNY', price: '¥28', trialDays: 7 }, [yearly]: { currency: 'CNY', price: '¥248', trialDays: 0 } });
  expect(rc.getOfferings).toHaveBeenCalledOnce();
  expect(await shop.buy(yearly)).toEqual({ ok: true });
  expect(rc.purchase).toHaveBeenCalledWith(expect.objectContaining({ rcPackage: year, customerEmail: 'demo@example.test' }));
});
it('黄历套餐缺失时不购买其它产品，用户取消与网络异常分开处理', async () => {
  rc.getOfferings.mockResolvedValueOnce({ current: other, all: { Other: other } });
  expect(await shop.buy(monthly)).toEqual({ ok: false, error: 'product-not-found' });
  expect(rc.purchase).not.toHaveBeenCalled();
  rc.purchase.mockRejectedValueOnce({ errorCode: 1234 }).mockRejectedValueOnce(Error('network'));
  expect(await shop.buy(monthly)).toEqual({ ok: false, cancelled: true });
  expect(await shop.buy(monthly)).toEqual({ ok: false, error: 'network' });
});
it('恢复只查黄历的有效权益。管理页优先使用商店链接，没有则走 Stripe 客户门户', async () => {
  const open = vi.spyOn(window, 'open').mockImplementation(() => ({ opener: null } as Window));
  rc.getCustomerInfo.mockResolvedValueOnce({ entitlements: { active: { member: { isSandbox: false } } } })
    .mockResolvedValueOnce({ entitlements: { active: { Huangli_Member: { isSandbox: false } } } })
    .mockResolvedValueOnce({ managementURL: 'https://example.test/manage' });
  expect(await shop.restore()).toBe(false);
  expect(await shop.restore()).toBe(true);
  await shop.manage!();
  await shop.manage!();
  expect(open.mock.calls).toEqual([['https://example.test/manage', '_blank'], [STRIPE_PORTAL, '_blank']]);
  expect(rc.purchase).not.toHaveBeenCalled();
});
