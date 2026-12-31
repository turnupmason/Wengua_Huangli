import { useEffect, useSyncExternalStore } from 'react';
import type { EntitlementAnswer } from '../domain/almanacShared';
import type { HuangliProductId } from '../domain/products';
import { isNative } from './native';
import { purchaseProvider as store } from './store';

// 商店受理和黄历服务器确认权益是两件事。这里只记界面状态，绝不用它授予访问权限。
// 弹窗关闭、重开或切换账号时，仍能看到原账号未完成的操作。
type Receipt = 'purchase' | 'restore' | 'unknown';
type Checkout = {
  busy?: 'buy' | 'restore';
  pending?: Receipt;
  /** 问过商店，没有等确认的这一笔：不再叫人点「恢复购买」原地打转（盲审六 x39f-4）。 */
  none?: boolean;
  error?: string;
  message?: string;
};
type Refresh = () => Promise<EntitlementAnswer | null> | void;
const sessions = new Map<string, Checkout>();
// 还不知道付成没有的那笔记在本机三天：重开 App 只剩「免费试 7 天」，等于请人再付一次（盲审三 t21f-3）
const KEPT = 'huangli.checkout.v1', KEEP_MS = 3 * 864e5;
const kept = (): Record<string, { p: Receipt; at: number }> => { try { const x: unknown = JSON.parse(localStorage.getItem(KEPT) ?? '{}'); return x && typeof x === 'object' ? x as Record<string, { p: Receipt; at: number }> : {}; } catch { return {}; } };
for (const [id, v] of Object.entries(kept())) if (['purchase', 'restore', 'unknown'].includes(v?.p) && Date.now() - v.at < KEEP_MS) sessions.set(id, { pending: v.p });
function keep(id: string, p?: Receipt) {
  const all = kept();
  if (all[id]?.p === p) return;
  if (p) all[id] = { p, at: Date.now() }; else delete all[id];
  try { if (Object.keys(all).length) localStorage.setItem(KEPT, JSON.stringify(all)); else localStorage.removeItem(KEPT); } catch { /* 存不了就只管这一次 */ }
}
const listeners = new Set<() => void>();
const empty: Checkout = {};
function subscribe(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
function update(id: string, next: Checkout) {
  if (next === empty) sessions.delete(id);
  else sessions.set(id, next);
  keep(id, next.pending);
  for (const f of listeners) f();
}

// 只限制读取购买记录的等待时间。收银台由顾客操作，不能因超时重试付款。
async function readPurchases() {
  let timer: number | undefined;
  try {
    return await Promise.race([store.restore(), new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(Error('timeout')), 15000);
    })]);
  } finally {
    window.clearTimeout(timer);
  }
}

/** App 里没登录就付款的那个身份。 */
export const GUEST_ID = 'guest';
/** 有一笔还不知道付成没有：「我的」那张卡、不登录点进账号页，都先说这一笔（盲审六 x21f-1、x39f-4）。查过没有的不算。 */
const waits = (id: string) => { const x = sessions.get(id); return !!x?.pending && !x.none; };
export const usePayWaits = (id = GUEST_ID) => useSyncExternalStore(subscribe, () => waits(id), () => false);

export function useCheckout(id: string, member: boolean, refresh: Refresh) {
  const state = useSyncExternalStore(subscribe, () => sessions.get(id) ?? empty, () => empty);
  const { pending, busy } = state;
  useEffect(() => {
    if (!pending || busy) return;
    if (member) { update(id, empty); return; }
    // 订单可能先于 Webhook 和权益同步返回。只重查会员，绝不重试扣款。
    const timers = [2000, 6500].map(ms => window.setTimeout(() => void refresh(), ms));
    return () => timers.forEach(t => window.clearTimeout(t));
  }, [id, pending, busy, member, refresh]);

  async function buy(product: HuangliProductId) {
    const current = sessions.get(id);
    if (member || current?.busy || current?.pending) return;
    update(id, { busy: 'buy' });
    try {
      const result = await store.buy(product);
      if (result.cancelled) return update(id, { message: '已取消，没有扣钱。' });
      if (result.error === 'product-not-found') return update(id, { error: '套餐暂不可用，未扣款。请稍后重试。' });
      if (!result.ok) throw Error('checkout');
      if (store.isTest) return update(id, { message: '开发测试购买，未扣款；服务器上的会员状态仍由开发开关决定。' });
      update(id, { pending: 'purchase' });
    } catch {
      update(id, { pending: 'unknown' });
    }
    void refresh();
  }

  async function restore() {
    const previous = sessions.get(id);
    if (previous?.busy) return;
    update(id, { busy: 'restore', pending: previous?.pending });
    try {
      const active = await readPurchases();
      const answer = await refresh();
      if (answer?.status === 'member') return update(id, empty);
      if (active) return update(id, { pending: 'restore' });
      const none = answer?.status === 'free' || isNative() /* App 里刚问过苹果，没有就是没有 */ || store.isTest;
      if (previous?.pending && none) return update(id, { pending: 'unknown' /* 商店说没有这笔了：不再写「已收到订阅记录」，也能回套餐 */, none });
      update(id, {
        pending: previous?.pending,
        error: none
          ? `没有找到可恢复的购买。${isNative() ? '请换回开通时用的苹果账户再试；当时登录过的，先登录。' : '请换回开通时用的问卦账号再试。'}`
          : '暂时无法核对会员状态，请稍后再试。',
      });
    } catch {
      update(id, { pending: previous?.pending, error: '恢复购买未完成，请检查网络后重试。' });
    }
  }

  return { ...state, buy, restore, dismiss: () => {
    if (!sessions.get(id)?.busy) update(id, empty);
  } };
}
