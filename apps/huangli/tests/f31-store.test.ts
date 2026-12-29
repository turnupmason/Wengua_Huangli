/**
 * App 内购（f31）：Capacitor 的插件对象什么属性都答应，then 也是，而且从不回调。
 * 把它从 async 函数里直接交出去，外面的 await 永远等不到——查价、购买、恢复都卡住。这里用同一个脾气的假插件守着。
 */
import { expect, it, vi } from 'vitest';

const calls: string[] = [];
vi.mock('@revenuecat/purchases-capacitor', () => {
  const real: Record<string, (o?: unknown) => Promise<unknown>> = {
    configure: async () => ({}),
    getOfferings: async () => ({ all: { huangli: { availablePackages: [
      { identifier: '$rc_annual', product: { identifier: 'huangli.member.yearly', priceString: '$29.99', introPrice: { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1 } } },
      { identifier: '$rc_monthly', product: { identifier: 'huangli.member.monthly', priceString: '$5.99', introPrice: null } },
    ] } } }),
    purchasePackage: async () => ({}),
    restorePurchases: async () => ({ customerInfo: { entitlements: { active: {} } } }),
  };
  // 同 @capacitor/core 的 registerPlugin：没有的方法也给一个函数（原生报「not implemented」），then 被调时不回调
  const Purchases = new Proxy({}, { get: (_, k: string) => (o?: unknown) => { calls.push(k); return real[k] ? real[k](o) : new Promise(() => {}); } });
  return { Purchases };
});
vi.mock('../src/services/cloud', async (orig) => ({
  ...(await orig<typeof import('../src/services/cloud')>()),
  supabase: async () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'qa-app' } } } }) } }),
}));

it('查价、购买、恢复都等得到结果，不去调插件的 then', async () => {
  const { nativeStore } = await import('../src/services/store');
  const done = <T,>(p: Promise<T>) => Promise.race([p, new Promise<'卡住了'>((r) => setTimeout(() => r('卡住了'), 1500))]);
  expect(await done(nativeStore.offers!())).toEqual({ 'huangli.member.yearly': { price: '$29.99', trialDays: 7 }, 'huangli.member.monthly': { price: '$5.99', trialDays: 0 } });
  expect(await done(nativeStore.buy('huangli.member.yearly'))).toEqual({ ok: true });
  expect(await done(nativeStore.restore())).toBe(false);
  expect(calls).not.toContain('then');
  expect(calls.filter((k) => k === 'configure')).toHaveLength(1); // 只配一次
});
