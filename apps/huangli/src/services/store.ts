/**
 * 网页付款（迁自 Wengua_Meihua apps/mobile/src/services/webStore.ts 与 domain/membership.ts 的购买部分）：
 * Stripe，经 RevenueCat Web Billing。与问卦 · 梅花易数同一个 RevenueCat 项目、同一组商品与权益 'member'
 * （创始人 2026-12-06：同一个账号、同一份会员），所以在哪边开通，两边都是会员。
 * 买完调用问卦的 edge function claim-purchases，把 RevenueCat 的记录写进 memberships，服务器（server/almanac.ts）随即认出会员。
 * 只卖包月、包年（D-0007）；问卦的单次解锁不在黄历出售。
 */
import type { Package, Purchases } from '@revenuecat/purchases-js';
import { CLOUD, accountsReady, supabase, webStoreReady } from './cloud';
import type { HuangliProductId } from '../domain/products';

export interface PurchaseResult {
  ok: boolean;
  /** 访客关掉了付款页：什么都不说。 */
  cancelled?: boolean;
  error?: string;
}

export interface PurchaseProvider {
  /** false：还不能付款（开通页说明原因）。 */
  available: boolean;
  /** 开发测试：不扣款，也不改服务器上的会员。 */
  isTest: boolean;
  buy(product: HuangliProductId): Promise<PurchaseResult>;
  /** 从 RevenueCat 重新同步到账号；返回是否找到有效会员。 */
  restore(): Promise<boolean>;
  /** 付款页自己的本地价格。 */
  prices?(): Promise<Partial<Record<HuangliProductId, string>>>;
  /** 这个账号每种订阅还能免费试用几天（Stripe 里设的，用过就没有）。 */
  freeTrials?(): Promise<Partial<Record<HuangliProductId, number>>>;
  /** 打开 Stripe 的订阅管理页（换卡、取消）。 */
  manage?(): Promise<void>;
}

/** Offering 里的套餐 → 商品（套餐里 App Store 与 Stripe 的商品并列，Stripe 的 ID 是 price_…，所以按套餐认）。 */
export const PACKAGE_PRODUCT: Record<string, HuangliProductId> = {
  $rc_monthly: 'wengua.member.monthly',
  $rc_annual: 'wengua.member.yearly',
};

/** ISO 8601 时长（P3D、P1W、P1M）折成天；读不出是 0。 */
export function isoDays(period: string | null | undefined): number {
  const m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/.exec(period ?? '');
  if (!m) return 0;
  const [y, mo, w, d] = m.slice(1).map((x) => Number(x ?? 0));
  return y * 365 + mo * 30 + w * 7 + d;
}

/** 付款页语言：RevenueCat 的简体中文叫 zh_Hans。 */
export const checkoutLocale = (lang = typeof document === 'undefined' ? '' : document.documentElement.lang) => (/^zh/i.test(lang) ? 'zh_Hans' : 'en');

const productOf = (p: Package) => p.webBillingProduct ?? p.rcBillingProduct;

/** 在售套餐，按我们的商品 ID：先看套餐名，再看商品 ID。 */
export function byProduct(all: Package[]): Map<string, Package> {
  const out = new Map<string, Package>();
  for (const p of all) {
    if (!productOf(p)) continue;
    const id = PACKAGE_PRODUCT[p.identifier] ?? productOf(p).identifier;
    if (!out.has(id)) out.set(id, p);
  }
  return out;
}

let rc: Purchases | null = null;
/** 已登录账号的 RevenueCat（RevenueCat 用户就是 Supabase 账号）。 */
async function ready(): Promise<{ purchases: Purchases; email: string | null }> {
  const { data } = await (await supabase()).auth.getSession();
  const u = data.session?.user;
  if (!u || u.is_anonymous) throw new Error('no-account');
  const { Purchases } = await import('@revenuecat/purchases-js');
  if (!rc) rc = Purchases.configure({ apiKey: CLOUD.revenueCatWebKey, appUserId: u.id });
  else if (rc.getAppUserId() !== u.id) await rc.changeUser(u.id);
  return { purchases: rc, email: u.email ?? null };
}

async function packages(purchases: Purchases): Promise<Map<string, Package>> {
  const offerings = await purchases.getOfferings();
  const current = offerings.current ? [offerings.current] : [];
  return byProduct([...current, ...Object.values(offerings.all)].flatMap((o) => o.availablePackages));
}

/** RevenueCat 的记录写进 memberships（问卦的 claim-purchases），返回是否有效会员。 */
async function claim(): Promise<boolean> {
  const { data, error } = await (await supabase()).functions.invoke('claim-purchases', { body: {} });
  if (error) throw error;
  return !!data?.plan && data.plan !== 'free';
}

const changed = () => window.dispatchEvent(new Event('huangli:auth-changed'));

const webStore: PurchaseProvider = {
  available: true,
  isTest: false,
  async buy(product) {
    try {
      const { purchases, email } = await ready();
      const pkg = (await packages(purchases)).get(product);
      if (!pkg) return { ok: false, error: 'product-not-found' };
      await purchases.purchase({ rcPackage: pkg, ...(email ? { customerEmail: email } : {}), selectedLocale: checkoutLocale() });
      await claim().catch(() => false);
      changed();
      return { ok: true };
    } catch (e) {
      const { ErrorCode } = await import('@revenuecat/purchases-js');
      const code = (e as { errorCode?: number })?.errorCode;
      return code === ErrorCode.UserCancelledError ? { ok: false, cancelled: true } : { ok: false, error: (e as Error)?.message ?? 'purchase-failed' };
    }
  },
  async restore() {
    await ready();
    const active = await claim();
    changed();
    return active;
  },
  async prices() {
    try {
      const { purchases } = await ready();
      const all = await packages(purchases);
      const out: Partial<Record<HuangliProductId, string>> = {};
      for (const id of Object.values(PACKAGE_PRODUCT)) if (all.get(id)) out[id] = productOf(all.get(id)!).price.formattedPrice;
      return out;
    } catch {
      return {};
    }
  },
  async freeTrials() {
    try {
      const { purchases } = await ready();
      const all = await packages(purchases);
      const out: Partial<Record<HuangliProductId, number>> = {};
      for (const id of Object.values(PACKAGE_PRODUCT)) {
        const phase = all.get(id) ? productOf(all.get(id)!).freeTrialPhase : null;
        const days = phase ? isoDays(phase.periodDuration) : 0;
        if (days) out[id] = days;
      }
      return out;
    } catch {
      return {};
    }
  },
  async manage() {
    const { purchases } = await ready();
    const url = (await purchases.getCustomerInfo()).managementURL;
    if (url) window.open(url, '_blank', 'noopener');
  },
};

/** 开发预览没配键值：点了就算「买到」，不扣款（服务器上的会员仍由 HUANGLI_DEV_ENTITLEMENT 决定）。 */
const testStore: PurchaseProvider = {
  available: true,
  isTest: true,
  buy: async () => ({ ok: true }),
  restore: async () => false,
};

/** 还不能付款（配了账号但没配 RevenueCat 网页 key）。 */
const noStore: PurchaseProvider = {
  available: false,
  isTest: false,
  buy: async () => ({ ok: false, error: 'store-not-connected' }),
  restore: async () => false,
};

export const purchaseProvider: PurchaseProvider = webStoreReady() ? webStore : !accountsReady() && import.meta.env?.DEV ? testStore : noStore;
