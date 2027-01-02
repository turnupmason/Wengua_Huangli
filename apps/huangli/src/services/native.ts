/**
 * iOS 壳（Capacitor）专用：平台判断、原生「通过 Apple 登录」与微信登录（App 内购在 store.ts 的 nativeStore）。网页版不加载这里的插件。
 * App Store 规则：App 里不能走网页付款，所以 iOS 上只用 App 内购；有第三方登录时必须给「通过 Apple 登录」，
 * Google 用系统自带的登录小窗（ASWebAuthenticationSession），登完经 /api/auth/back 转回来。
 * 与网页同一个 RevenueCat 项目、同一个顾客（App User ID = Supabase 用户 id），只卖黄历的两个商品，权益 huangli_member（D-0009）。
 * 未在真机验证（本仓库环境没有 Mac）：上架前照 docs/ios/IOS.md 第 5 节逐项实测。
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { CLOUD, supabase } from './cloud';
import { apiBase, wechatTokenHash } from './api';

export const isNative = () => Capacitor.isNativePlatform();

/** 工程自带的原生插件（ios/App/App/AppleSignIn.swift）：只回 identity token。 */
const AppleSignIn = registerPlugin<{ authorize(o: { nonce: string }): Promise<{ identityToken: string }> }>('AppleSignIn');

/** 原生「通过 Apple 登录」：Apple 给 identity token，交给 Supabase（Supabase 的 Apple 提供方要把 com.wengualabs.huangli 列进 Client IDs）。 */
export async function signInWithAppleNative(): Promise<void> {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  const hashed = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))), (b) => b.toString(16).padStart(2, '0')).join('');
  const { identityToken } = await AppleSignIn.authorize({ nonce: hashed });
  const { error } = await (await supabase()).auth.signInWithIdToken({ provider: 'apple', token: identityToken, nonce: raw });
  if (error) throw error;
}

const WebSignIn = registerPlugin<{ open(o: { url: string }): Promise<{ url: string }> }>('WebSignIn');

/** App 里「通过 Google 登录」：Google 不许在 App 自己的网页里登录，所以开系统的登录小窗。另起一个只用这一次的客户端走 PKCE，拿到会话再交给平常那个。 */
export async function signInWithGoogleNative(): Promise<void> {
  const [main, { createClient }] = await Promise.all([supabase(), import('@supabase/supabase-js')]);
  const once = createClient(CLOUD.supabaseUrl, CLOUD.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'huangli.google' } });
  const asked = await once.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${apiBase()}/api/auth/back`, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
  if (asked.error) throw asked.error;
  const back = new URL((await WebSignIn.open({ url: `${apiBase()}/api/auth/google${new URL(asked.data.url).search}` })).url).searchParams /* 末尾可能带「#」，不能自己切 */, code = back.get('code');
  if (!code) throw Object.assign(new Error(back.get('error') ?? 'sign-in-failed'), back.get('error') === 'access_denied' ? { code: 'canceled' } : {});
  const got = await once.auth.exchangeCodeForSession(code);
  if (got.error) throw got.error;
  const { access_token, refresh_token } = got.data.session;
  const { error } = await main.auth.setSession({ access_token, refresh_token });
  if (error) throw error;
}

/** 工程自带的原生插件（ios/App/App/AppleSignIn.swift 的 WechatSignInPlugin）：装了微信且填了 AppID 才 available。 */
const WechatSignIn = registerPlugin<{ available(): Promise<{ available: boolean }>; authorize(): Promise<{ code: string }> }>('WechatSignIn');

/** 这台手机能不能用微信登录（没装微信、App 还没填 AppID 都是 false；网页扫码见 accounts.ts webWechatReady）。 */
export const wechatReady = (): Promise<boolean> =>
  isNative() ? WechatSignIn.available().then((r) => r.available, () => false) : Promise.resolve(false);

/** 微信登录：微信给一次性 code → 服务器换成一次性登录凭据（server/wechat.ts）→ Supabase 会话。 */
export async function signInWithWechatNative(): Promise<void> {
  const { code } = await WechatSignIn.authorize();
  const { tokenHash } = await wechatTokenHash(code);
  const { error } = await (await supabase()).auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
  if (error) throw error;
}
