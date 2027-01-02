/**
 * 账号与付款的线上服务（迁自 Wengua_Meihua apps/mobile/src/services/cloud.ts，只留网页部分）。
 * 问卦•黄历与问卦•梅花易数用同一个问卦账号（同一 Supabase 项目、同一 RevenueCat 项目），会员分开（D-0009）。
 * 会话存在 'wengua.auth.v1'，与梅花易数网页同名，
 * 两者在同一域名下时登录一次即可。键值只从构建环境读（.env.example），不写进代码。
 */
import type { SupabaseClient } from '@supabase/supabase-js';

const env = (import.meta.env ?? {}) as Record<string, string | undefined>;

export const CLOUD = {
  supabaseUrl: env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '',
  /** RevenueCat 里 Stripe 应用的公开 key（strp_… 或 Web Billing 的 rcb_…），与问卦网页同一个。 */
  revenueCatWebKey: env.VITE_REVENUECAT_WEB_KEY ?? '',
  /** 显示「手机号登录」，不等 Supabase 报告短信登录已开。 */
  phoneLogin: env.VITE_PHONE_LOGIN === '1',
  /** 微信开放平台「网站应用」的 AppID（公开值）；空着就不出现微信登录。 */
  wechatWebAppId: env.VITE_WECHAT_WEB_APP_ID ?? '',
};

/** 微信登录的账号邮箱是服务器按 unionid 推出来的（server/wechat.ts），不收信：不给人看，也不能拿去寄账单。 */
export const realEmail = (email: string | null | undefined) => (email && !/@wechat\.wengualabs\.com$/.test(email) ? email : null);

/** 订阅旁边按 App Store 规则要给的隐私政策与使用条款（与问卦同一份）。 */
export const LEGAL = {
  privacy: env.VITE_PRIVACY_URL || 'https://wengualabs.com/privacy',
  terms: env.VITE_TERMS_URL || 'https://wengualabs.com/terms',
};

/** 能登录（配了 Supabase）。 */
export const accountsReady = () => !!(CLOUD.supabaseUrl && CLOUD.supabaseAnonKey);
/** 网页能付款：Stripe，经 RevenueCat Web Billing。 */
export const webStoreReady = () => !!CLOUD.revenueCatWebKey && accountsReady();

export const SESSION_KEY = 'wengua.auth.v1';
let client: Promise<SupabaseClient> | null = null;
let firstUse: (() => void) | undefined;
// 访客首次主动使用账号功能时，在调用方取得客户端之前接好登录监听。
export function onFirstAccountUse(start: () => void) {
  if (client) start();
  else firstUse = start;
}
/** Supabase 客户端，第一次用时才加载（没配键值的预览从不加载它）。 */
export function supabase(): Promise<SupabaseClient> {
  if (!accountsReady()) return Promise.reject(new Error('accounts-not-configured'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(CLOUD.supabaseUrl, CLOUD.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: SESSION_KEY },
    }),
  ).catch((error) => {
    // 首次加载分包时断网，不能把失败的 Promise 留给重连后的所有请求。
    client = null;
    throw error;
  });
  // 先清回调，订阅本身调用 supabase() 时只复用同一个 Promise。
  const notify = firstUse;
  firstUse = undefined;
  notify?.();
  return client;
}
