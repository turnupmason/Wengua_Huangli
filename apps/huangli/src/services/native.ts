/**
 * iOS 壳（Capacitor）专用：平台判断、原生「通过 Apple 登录」与微信登录（App 内购在 store.ts 的 nativeStore）。网页版不加载这里的插件。
 * App Store 规则：App 里不能走网页付款，所以 iOS 上只用 App 内购；有第三方登录时必须给「通过 Apple 登录」，
 * Google 网页跳转在 App 里回不来，iOS 上不显示（AccountSheet）。
 * 与网页同一个 RevenueCat 项目、同一个顾客（App User ID = Supabase 用户 id），只卖黄历的两个商品，权益 huangli_member（D-0009）。
 * 未在真机验证（本仓库环境没有 Mac）：上架前照 docs/ios/IOS.md 第 5 节逐项实测。
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { supabase } from './cloud';
import { wechatTokenHash } from './api';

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

/** 工程自带的原生插件（ios/App/App/AppleSignIn.swift 的 WechatSignInPlugin）：装了微信且填了 AppID 才 available。 */
const WechatSignIn = registerPlugin<{ available(): Promise<{ available: boolean }>; authorize(): Promise<{ code: string }> }>('WechatSignIn');

/** 这台手机能不能用微信登录（网页版、没装微信、App 还没填 AppID 都是 false）。 */
export const wechatReady = (): Promise<boolean> =>
  isNative() ? WechatSignIn.available().then((r) => r.available, () => false) : Promise.resolve(false);

/** 微信登录：微信给一次性 code → 服务器换成一次性登录凭据（server/wechat.ts）→ Supabase 会话。 */
export async function signInWithWechatNative(): Promise<void> {
  const { code } = await WechatSignIn.authorize();
  const { tokenHash } = await wechatTokenHash(code);
  const { error } = await (await supabase()).auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
  if (error) throw error;
}
