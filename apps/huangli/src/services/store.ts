/**
 * 网页付款（参照 Wengua_Meihua apps/mobile/src/services/webStore.ts 与 domain/membership.ts 的购买部分）：
 * Stripe，经 RevenueCat Web Billing。与梅花易数同一个 RevenueCat 项目、同一个顾客（App User ID = Supabase 用户 id），
 * 但黄历只卖自己的 huangli.member.monthly／yearly，权益 huangli_member，放在黄历自己的 Offering（D-0009）：
 * 只买黄历的人在梅花易数里仍是免费。买完服务器（server/almanac.ts）用 RevenueCat REST 读 huangli_member。
 * 不调用梅花易数的 claim-purchases（它只管权益 member）。只卖包月、包年（D-0007）。
 */
import type { Package, Purchases } from '@revenuecat/purchases-js';
import { CLOUD, accountsReady, realEmail, supabase, webStoreReady } from './cloud';
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor';
import { isNative } from './native';

/** 黄历的 RevenueCat 权益与 Offering（D-0009）；Offering 名可用 VITE_REVENUECAT_OFFERING 换。 */
export const HUANGLI_ENTITLEMENT = 'huangli_member';
/** 等过网络再开新窗口，Safari 会拦：拦了就在本页打开（不用 noopener 参数：带了它成功也返回 null）。 */
export function openOut(url: string) {
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else window.location.assign(url);
}
/** Stripe 后台「Customer portal」的登录页（公开地址，顾客填邮箱收登录链接后取消、换卡、看账单）。 */
export const STRIPE_PORTAL = 'https://billing.stripe.com/p/login/cNidR87pkecl01cg2pfEk00';
export const HUANGLI_OFFERING = ((import.meta.env ?? {}) as Record<string, string | undefined>).VITE_REVENUECAT_OFFERING || 'huangli';
import type { HuangliProductId } from '../domain/products';

export interface PurchaseResult {
  ok: boolean;
  /** 访客关掉了付款页：什么都不说。 */
  cancelled?: boolean;
  error?: string;
}

export type Offers = Partial<Record<HuangliProductId, { price: string; trialDays: number; currency?: string }>>;

export interface PurchaseProvider {
  /** false：还不能付款（开通页说明原因）。 */
  available: boolean;
  /** 开发测试：不扣款，也不改服务器上的会员。 */
  isTest: boolean;
  buy(product: HuangliProductId): Promise<PurchaseResult>;
  /** 从 RevenueCat 重新读这个账号的黄历会员；返回是否有效。 */
  restore(): Promise<boolean>;
  /** 一次读取同一批商品的本地价格和试用资格，避免两次请求返回不同版本。 */
  offers?(): Promise<Offers>;
  /** 打开 Stripe 的订阅管理页（换卡、取消）。 */
  manage?(): Promise<void>;
  /** 这个账号在商店里有没有能管理的订阅（服务器没认成会员时也要能取消）。 */
  manageable?(): Promise<boolean>;
  /** 没登录就开通过的，登录以后把会员带到账号上；没有要带的回 false。 */
  carry?(): Promise<boolean>;
}

/** 黄历 Offering 里的套餐 → 商品（套餐里 App Store 与 Stripe 的商品并列，Stripe 的 ID 是 price_…，所以按套餐认）。 */
export const PACKAGE_PRODUCT: Record<string, HuangliProductId> = {
  $rc_monthly: 'huangli.member.monthly',
  $rc_annual: 'huangli.member.yearly',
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
  return { purchases: rc, email: realEmail(u.email) /* 没有真邮箱的，付款页自己会问 */ };
}

/** 只看黄历的 Offering：梅花易数的 Offering（current）里是梅花易数会员，绝不能在这里卖出去。 */
async function packages(purchases: Purchases): Promise<Map<string, Package>> {
  const offerings = await purchases.getOfferings();
  // 后台建的是「Huangli」：Offering 名不分大小写。
  const own = Object.entries(offerings.all).find(([id]) => id.toLowerCase() === HUANGLI_OFFERING.toLowerCase())?.[1];
  return byProduct((own?.availablePackages ?? []).filter((p) => PACKAGE_PRODUCT[p.identifier] || /^huangli\./.test(productOf(p)?.identifier ?? '')));
}

/** 和服务器同一口径（server/almanac.ts huangliOf）：正式网站不认测试卡（沙盒）买的，开发服务器认。 */
export const countsAsMember = (e: { isSandbox: boolean } | undefined, sandboxOk = !!import.meta.env?.DEV) => !!e && (!e.isSandbox || sandboxOk);

/** 有效权益里的黄历会员：名字不分大小写（后台曾建成 Huangli_Member），与服务器同法。 */
export const huangliActive = <T>(active: Record<string, T>) => Object.entries(active).filter(([k]) => k.toLowerCase() === HUANGLI_ENTITLEMENT).map(([, e]) => e);

async function active(purchases: Purchases): Promise<boolean> {
  return huangliActive((await purchases.getCustomerInfo()).entitlements.active).some((e) => countsAsMember(e));
}

const webStore: PurchaseProvider = {
  available: true,
  isTest: false,
  async buy(product) {
    try {
      const { purchases, email } = await ready();
      const pkg = (await packages(purchases)).get(product);
      if (!pkg) return { ok: false, error: 'product-not-found' };
      await purchases.purchase({ rcPackage: pkg, ...(email ? { customerEmail: email } : {}), selectedLocale: checkoutLocale() });
      return { ok: true };
    } catch (e) {
      const { ErrorCode } = await import('@revenuecat/purchases-js');
      const code = (e as { errorCode?: number })?.errorCode;
      return code === ErrorCode.UserCancelledError ? { ok: false, cancelled: true } : { ok: false, error: (e as Error)?.message ?? 'purchase-failed' };
    }
  },
  async restore() {
    const { purchases } = await ready();
    return active(purchases);
  },
  async offers() {
    const { purchases } = await ready();
    const all = await packages(purchases);
    const out: Offers = {};
    for (const id of Object.values(PACKAGE_PRODUCT)) {
      const pkg = all.get(id);
      if (!pkg) continue;
      const product = productOf(pkg);
      if (product.price?.formattedPrice) out[id] = {
        price: product.price.formattedPrice, currency: product.price.currency,
        trialDays: isoDays(product.freeTrialPhase?.periodDuration),
      };
    }
    return out;
  },
  async manageable() {
    try {
      const { purchases } = await ready();
      const c = await purchases.getCustomerInfo();
      // 有管理页地址，或有在续的订阅（直接接 Stripe 时没有地址，走 Stripe 的客户订阅管理页）
      return !!c.managementURL || (!!STRIPE_PORTAL && c.activeSubscriptions.size > 0);
    } catch {
      return false;
    }
  },
  async manage() {
    // 直接接 Stripe 时 RevenueCat 不给管理页地址（创始人 2026-12-15 线上点了打不开）：退回 Stripe 自带的客户订阅管理页。
    const url = (await ready().then(({ purchases }) => purchases.getCustomerInfo()).then((c) => c.managementURL).catch(() => null)) || STRIPE_PORTAL;
    if (!url) throw new Error('no-management-url');
    openOut(url);
  },
};

// ---------------------------------------------------------------- iOS 壳：App 内购（RevenueCat iOS SDK；未在真机验证，见 docs/ios/IOS.md）

/** RevenueCat → 问卦项目 → API keys → App Store 应用的公开 key（appl_…），构建时由 .env.app 给。 */
const IOS_KEY = ((import.meta.env ?? {}) as Record<string, string | undefined>).VITE_REVENUECAT_IOS_KEY ?? '';
export const nativeStoreReady = () => isNative() && !!IOS_KEY && accountsReady();

let who: string | null = null;
/** 这台手机没登录就开通、恢复过：记着匿名身份，登录以后把会员带过去（carry）。 */
const GUEST = 'huangli.guest';
/** 不登录也能开通（审核指南 5.1.1(v)）：只看价钱不建身份；act（付款、恢复）时才建一个不带邮箱的匿名身份，服务器照样按它认会员。网页付款仍要登录。 */
async function rcNative(act = false) {
  const { auth } = await supabase();
  let u = (await auth.getSession()).data.session?.user;
  if (!u && act) {
    const { data, error } = await auth.signInAnonymously();
    if (error || !data.user) throw error ?? new Error('no-account');
    u = data.user;
  }
  if (act && u?.is_anonymous) localStorage.setItem(GUEST, u.id);
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  if (who === null) await Purchases.configure({ apiKey: IOS_KEY, ...(u ? { appUserID: u.id } : {}) });
  else if (u && who !== u.id) await Purchases.logIn({ appUserID: u.id });
  who = u?.id ?? who ?? '';
  // 不能把 Purchases 本身从 async 里交出去：Capacitor 的插件对象什么属性都答应，Promise 会当它是 thenable 去调 Purchases.then()，
  // 原生没有这个方法，外面那个 await 永远等不到（查价、购买、恢复、管理订阅全卡住）。包一层再交。
  return { rc: Purchases };
}

/** 只看黄历的 Offering（梅花易数的 current 绝不能在这里卖）。 */
async function nativePackages(): Promise<Map<string, PurchasesPackage>> {
  const all = (await (await rcNative()).rc.getOfferings()).all;
  const own = Object.entries(all).find(([id]) => id.toLowerCase() === HUANGLI_OFFERING.toLowerCase())?.[1];
  const out = new Map<string, PurchasesPackage>();
  for (const p of own?.availablePackages ?? []) {
    const id = PACKAGE_PRODUCT[p.identifier] ?? p.product.identifier;
    if (/^huangli\./.test(id) && !out.has(id)) out.set(id, p);
  }
  return out;
}

const UNIT_DAYS: Record<string, number> = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 };

export const nativeStore: PurchaseProvider = {
  available: true,
  isTest: false,
  async buy(product) {
    try {
      const pkg = (await nativePackages()).get(product);
      if (!pkg) return { ok: false, error: 'product-not-found' };
      await (await rcNative(true)).rc.purchasePackage({ aPackage: pkg });
      return { ok: true };
    } catch (e) {
      return (e as { userCancelled?: boolean | null })?.userCancelled ? { ok: false, cancelled: true } : { ok: false, error: (e as Error)?.message ?? 'purchase-failed' };
    }
  },
  async restore() {
    const { customerInfo } = await (await rcNative(true)).rc.restorePurchases();
    return huangliActive(customerInfo.entitlements.active).length > 0;
  },
  async offers() {
    const out: Offers = {};
    for (const [id, pkg] of await nativePackages()) {
      const t = pkg.product.introPrice;
      if (pkg.product.priceString) out[id as HuangliProductId] = {
        price: pkg.product.priceString,
        trialDays: t && t.price === 0 ? (UNIT_DAYS[t.periodUnit] ?? 0) * t.periodNumberOfUnits : 0,
      };
    }
    return out;
  },
  async manage() {
    const { customerInfo } = await (await rcNative()).rc.getCustomerInfo();
    if (!customerInfo.managementURL) throw new Error('no-management-url');
    // 等过原生那一趟，已经不算「手指点的」：WKWebView 默认不让这时候 window.open（悄悄没反应）。直接换地址，壳把站外地址交给系统打开（Capacitor WebViewDelegationHandler）
    window.location.assign(customerInfo.managementURL);
  },
  async carry() {
    if (!localStorage.getItem(GUEST)) return false;
    await (await rcNative()).rc.syncPurchases(); // 苹果的购买记录归到现在登录的账号；没带成不清记号，下回再带
    localStorage.removeItem(GUEST);
    return true;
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

// iOS 壳里只用 App 内购（native.ts），绝不走网页付款（App Store 规则）。
export const purchaseProvider: PurchaseProvider = isNative()
  ? nativeStoreReady() ? nativeStore : noStore
  : webStoreReady() ? webStore : !accountsReady() && import.meta.env?.DEV ? testStore : noStore;
