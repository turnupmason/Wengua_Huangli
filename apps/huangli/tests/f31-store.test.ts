/**
 * App 内购（f31）：Capacitor 的插件对象什么属性都答应，then 也是，而且从不回调。
 * 把它从 async 函数里直接交出去，外面的 await 永远等不到——查价、购买、恢复都卡住。这里用同一个脾气的假插件守着。
 */
import { beforeEach, expect, it, vi } from 'vitest';

const calls: string[] = [], ids: unknown[] = [];
type U = { id: string; is_anonymous?: boolean };
let user: U | null = { id: 'qa-app' };
const kv = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => void kv.set(k, v), removeItem: (k: string) => void kv.delete(k) });
const asGuest = vi.fn(async () => ({ data: { user: (user = { id: 'ni-ming', is_anonymous: true }) }, error: null }));
beforeEach(() => { vi.resetModules(); calls.length = ids.length = 0; kv.clear(); asGuest.mockClear(); user = { id: 'qa-app' }; });
vi.mock('@revenuecat/purchases-capacitor', () => {
  const real: Record<string, (o?: unknown) => Promise<unknown>> = {
    configure: async (o) => (ids.push((o as { appUserID?: string }).appUserID), {}),
    logIn: async (o) => (ids.push((o as { appUserID: string }).appUserID), {}),
    syncPurchases: async () => {},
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
  supabase: async () => ({ auth: { getSession: async () => ({ data: { session: user && { user } } }), signInAnonymously: asGuest } }),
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

it('没登录：看价钱不建身份；付款时才建一个匿名身份，登录以后把会员带到账号上，只带一次', async () => {
  user = null;
  const { nativeStore } = await import('../src/services/store');
  await nativeStore.offers!();
  expect([asGuest.mock.calls.length, ids]).toEqual([0, [undefined]]);
  expect(await nativeStore.buy('huangli.member.yearly')).toEqual({ ok: true });
  expect([asGuest.mock.calls.length, ids]).toEqual([1, [undefined, 'ni-ming']]);
  await nativeStore.restore(); expect(asGuest).toHaveBeenCalledTimes(1); // 有了就用原来那个
  user = { id: 'jia' };
  expect(await nativeStore.carry!()).toBe(true);
  expect([ids.at(-1), calls.at(-1)]).toEqual(['jia', 'syncPurchases']);
  expect(await nativeStore.carry!()).toBe(false);
});
it('建不成匿名身份就不付款；登录着的不建，也没有要带的', async () => {
  user = null; asGuest.mockImplementationOnce((async () => ({ data: { user: null }, error: new Error('offline') })) as never);
  const { nativeStore } = await import('../src/services/store');
  expect(await nativeStore.buy('huangli.member.yearly')).toEqual({ ok: false, error: 'offline' });
  expect(calls).not.toContain('purchasePackage');
  user = { id: 'jia' };
  expect(await nativeStore.buy('huangli.member.yearly')).toEqual({ ok: true });
  expect([asGuest.mock.calls.length, await nativeStore.carry!()]).toEqual([1, false]);
});
