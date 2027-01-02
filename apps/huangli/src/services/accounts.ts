/**
 * 账号（迁自 Wengua_Meihua apps/mobile/src/services/accounts.ts 与 appAuth.ts 的网页部分）：
 * 通过 Apple 登录、Google（网页跳转）、微信（电脑网页扫码）、邮箱六位验证码、内部号的邮箱＋密码、手机短信验证码（Supabase 开了才显示）。
 * 与问卦•梅花易数同一个 Supabase 账号体系（cloud.ts）。
 *
 * 与原文件的差别：平常不建游客账号；只有 iPhone 上没登录就付款、恢复购买时建一个匿名身份（store.ts rcNative），它不算登录，这里一律当没登录；
 * 原生 Apple／Google 登录等 iOS 壳建立时再迁（docs/RELEASE.md）。
 * 登录状态一变就发 'huangli:auth-changed'（services/entitlement.ts 据此重查会员）。
 *
 * 开发预览没配 Supabase 时（只在 vite 开发服务器，不进构建产物）用本机假账号走通界面：验证码填 000000。
 */
import { useEffect, useState } from 'react';
import { setTokenProvider, wechatTokenHash } from './api';
import { CLOUD, SESSION_KEY, accountsReady, onFirstAccountUse, realEmail, supabase } from './cloud';
import { inChat } from './platform';

export interface CloudUser {
  id: string;
  email: string | null;
  /** 手机号登录的 E.164 号码。 */
  phone: string | null;
  /** 问卦「我的 → 个人资料」里取的名字，其次 Apple／Google 给的。 */
  name: string;
  /** 头像（data:image/…），在问卦里设的。 */
  avatar: string | null;
  anonymous: boolean;
  provider: string;
}

type SbUser = { id: string; email?: string | null; phone?: string | null; is_anonymous?: boolean; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> };
const toUser = (u: SbUser): CloudUser => ({
  id: u.id,
  email: realEmail(u.email),
  phone: u.phone ? `+${String(u.phone).replace(/^\+/, '')}` : null,
  name: String(u.user_metadata?.display_name || u.user_metadata?.full_name || u.user_metadata?.name || '').slice(0, 16),
  avatar: null,
  anonymous: !!u.is_anonymous,
  provider: u.app_metadata?.wechat_unionid ? 'wechat' : String(u.app_metadata?.provider ?? 'email'),
});

/** 称呼：名字，其次邮箱 @ 前，手机号只露尾号（与问卦同一规则）。 */
export const displayName = (u: CloudUser) => u.name || (u.email ? u.email.split('@')[0].slice(0, 16) : u.phone ? `尾号${u.phone.slice(-4)}` : u.provider === 'wechat' ? '微信用户' : '问卦用户');

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

// ---------------------------------------------------------------- 开发预览用的本机假账号

/** shortcut: 只为没有 Supabase 键值的本地开发预览；配了键值或正式构建时永远是 false。 */
export const DEV_ACCOUNTS = !accountsReady() && !!import.meta.env?.DEV;
const DEV_KEY = 'huangli.dev-account';
const devRead = (): CloudUser | null => {
  try {
    return JSON.parse(localStorage.getItem(DEV_KEY) || 'null') as CloudUser | null;
  } catch {
    return null;
  }
};
const devSignIn = (email: string | null, provider: string, phone: string | null = null): CloudUser => {
  const u: CloudUser = { id: 'dev-user', email, phone, name: provider === 'email' || provider === 'phone' ? '' : '开发账号', avatar: null, anonymous: false, provider };
  localStorage.setItem(DEV_KEY, JSON.stringify(u));
  changed();
  return u;
};
const devCode = (code: string) => {
  if (code.trim() !== '000000') throw new Error('bad-code');
};

// ---------------------------------------------------------------- 会话

const changed = () => window.dispatchEvent(new Event('huangli:auth-changed'));

let started = false;
let guest = false;

function freshCalendarVisit() {
  // 只优化没有回调参数、没有本机会话的公开入口。存储受限时由 SDK 自己恢复会话。
  if (location.search || (location.hash && !/^#\/[a-z]/.test(location.hash))) return false; // 登录跳回来的 # 后面不是页名
  if (/[?&](?:join|access_token|refresh_token|code|error|token_hash)=/.test(location.hash)) return false;
  try {
    return !localStorage.getItem(SESSION_KEY) && !localStorage.getItem(SESSION_KEY + '-code-verifier');
  } catch { return false; }
}
/** 程序启动时调用一次：接上令牌，登录状态变化时通知各页。 */
export function startAccounts(deferGuests = false) {
  if (started) return;
  started = true;
  if (DEV_ACCOUNTS) {
    setTokenProvider(async () => (devRead() ? 'dev-token' : null));
    return;
  }
  if (!accountsReady()) return;
  setTokenProvider(async () => {
    if (guest) return null;
    try {
      const { data } = await (await supabase()).auth.getSession();
      return data.session?.access_token ?? null;
    } catch {
      return null;
    }
  });
  // 网页 Apple／Google 跳转回来时，客户端在这里读出会话并发 SIGNED_IN。
  const subscribe = async (recovering = false) => {
    try {
      const sb = await supabase();
      sb.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN') setTimeout(returnAfterSignIn, 0);
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') setTimeout(changed, 0);
      });
      if (recovering) changed();
    } catch {
      // 离线冷开时账号分包可能还没存好。联网后重新订阅，并让账号和会员页重读会话。
      window.addEventListener('online', () => void subscribe(true), { once: true });
    }
  };
  const wx = wechatCode();
  if (wx) void finishWechat(wx);
  if (wx || !deferGuests || !freshCalendarVisit()) {
    void subscribe();
    return;
  }
  // 访客仍请求服务器核对会员资格。仅推迟下载账号 SDK，跨标签登录也能唤醒它。
  guest = true;
  const onStorage = (e: StorageEvent) => {
    if (e.key === SESSION_KEY && e.newValue) void supabase().catch(() => {});
  };
  const onResume = () => {
    if (document.visibilityState === 'visible' && !freshCalendarVisit()) void supabase().catch(() => {});
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onResume);
  document.addEventListener('visibilitychange', onResume);
  onFirstAccountUse(() => {
    guest = false;
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onResume);
    document.removeEventListener('visibilitychange', onResume);
    void subscribe(true);
  });
}

/** 现在登录的账号（游客会话不算）。 */
export async function currentUser(): Promise<CloudUser | null> {
  if (DEV_ACCOUNTS) return devRead();
  if (guest || !accountsReady()) return null;
  const { data } = await (await supabase()).auth.getSession();
  const u = data.session ? toUser(data.session.user) : null;
  return u && !u.anonymous ? u : null;
}

/** 问卦里存的名字与头像（public.user_kv 的 'profile'），没有就 null。 */
async function accountProfile(): Promise<{ name: string; avatar: string | null } | null> {
  const { data, error } = await (await supabase()).from('user_kv').select('value').eq('key', 'profile').maybeSingle();
  if (error) return null;
  const v = (data?.value ?? null) as { name?: unknown; avatar?: unknown } | null;
  if (!v) return null;
  return { name: typeof v.name === 'string' ? v.name : '', avatar: typeof v.avatar === 'string' && v.avatar.startsWith('data:image/') ? v.avatar : null };
}

/** 当前账号（带问卦里设的名字与头像），登录状态一变就更新。undefined = 还在读。 */
export function useAccount(): CloudUser | null | undefined {
  const [user, setUser] = useState<CloudUser | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const load = async () => {
      const u = await currentUser().catch(() => null);
      if (!live) return;
      setUser(u);
      if (u && !DEV_ACCOUNTS) {
        const p = await accountProfile().catch(() => null);
        if (live && p) setUser({ ...u, name: p.name || u.name, avatar: p.avatar });
      }
    };
    void load();
    window.addEventListener('huangli:auth-changed', load);
    return () => {
      live = false;
      window.removeEventListener('huangli:auth-changed', load);
    };
  }, []);
  return user;
}

// ---------------------------------------------------------------- 登录方式

/** Apple 或 Google：网页跳转出去，回来时由 startAccounts 读出会话。 */
export async function signInWith(method: 'apple' | 'google'): Promise<void> {
  if (DEV_ACCOUNTS) return void devSignIn(null, method);
  const back = window.location.href.split('#')[0];
  // 回到原来的页面（#/pick 等）：hash 放在 redirectTo 里会被 Supabase 的令牌片段覆盖，所以记在本机。
  try {
    sessionStorage.setItem('huangli.after-sign-in', window.location.hash);
  } catch {
    /* 只是方便 */
  }
  // Google 每次先出账号列表，不默认用浏览器里登着的那个账号（创始人 2026-12-14）。
  const queryParams = method === 'google' ? { prompt: 'select_account' } : undefined;
  const { error } = await (await supabase()).auth.signInWithOAuth({ provider: method, options: { redirectTo: back, queryParams } });
  if (error) throw error;
}

const WX_STATE = 'huangli.wx-state';
/** 网页能不能用微信登录：填了网站应用的 AppID，而且不是手机（自己屏幕上的码自己扫不了）、不在微信这类软件里。 */
export const webWechatReady = () => !!CLOUD.wechatWebAppId && !inChat() && Math.min(screen.width, screen.height) >= 600;

/** 微信扫码：跳到微信的二维码页，扫完带着一次性 code 回到这一页（wechatCode）。 */
export function signInWithWechatWeb() {
  if (DEV_ACCOUNTS) return void devSignIn(null, 'wechat');
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  // state 存不下就不去了：回来核不了是不是自己发起的
  sessionStorage.setItem(WX_STATE, state);
  sessionStorage.setItem('huangli.after-sign-in', location.hash);
  const q = new URLSearchParams({ appid: CLOUD.wechatWebAppId, redirect_uri: location.origin + location.pathname, response_type: 'code', scope: 'snsapi_login', state });
  location.assign(`https://open.weixin.qq.com/connect/qrconnect?${q}#wechat_redirect`);
}

/** 微信跳回来的 code；state 对不上（别人发来的链接）不认。认了就从网址里拿掉，刷新不会再用一次。 */
function wechatCode(): string | null {
  const q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state');
  if (!code || !state) return null;
  try {
    if (sessionStorage.getItem(WX_STATE) !== state) return null;
    sessionStorage.removeItem(WX_STATE);
  } catch {
    return null;
  }
  history.replaceState(null, '', location.pathname + location.hash);
  return code;
}

async function finishWechat(code: string) {
  try {
    const { tokenHash } = await wechatTokenHash(code, true);
    const { error } = await (await supabase()).auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
    if (error) throw error;
  } catch {
    returnAfterSignIn();
    // 说话的那一条（ui/Feel.tsx）首屏以后才到，早说了没人听见：等它来，最多半分钟
    let left = 100;
    const say = () => {
      if (document.querySelector('.feel-box')) setTimeout(() => window.dispatchEvent(new CustomEvent('huangli:said', { detail: '微信登录未完成，请重试。' })), 100);
      else if (left--) setTimeout(say, 300);
    };
    say();
  }
}

/** Apple／Google／微信跳转回来后，回到出发时的页面。 */
function returnAfterSignIn() {
  try {
    const hash = sessionStorage.getItem('huangli.after-sign-in');
    if (hash === null) return;
    sessionStorage.removeItem('huangli.after-sign-in');
    history.replaceState(null, '', hash || '#/today');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } catch {
    /* 只是方便 */
  }
}

/** 发六位验证码到邮箱（Supabase 邮件模板里有 {{ .Token }}）。 */
export async function sendEmailCode(email: string) {
  if (DEV_ACCOUNTS) return;
  const back = /^https?:/.test(window.location.origin) ? { emailRedirectTo: window.location.href.split('#')[0] } : {};
  const { error } = await (await supabase()).auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, ...back } });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, code: string): Promise<CloudUser> {
  if (DEV_ACCOUNTS) return devCode(code), devSignIn(email.trim(), 'email');
  const { data, error } = await (await supabase()).auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error || !data.user) throw error ?? new Error('sign-in-failed');
  return toUser(data.user);
}

/** 邮箱＋密码：公司的内部号（问卦 supabase/migrations/20261204110000_insider_accounts.sql）。普通用户用验证码。 */
export async function signInWithPassword(email: string, password: string): Promise<CloudUser> {
  if (DEV_ACCOUNTS) return devSignIn(email.trim().toLowerCase(), 'email');
  const { data, error } = await (await supabase()).auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error || !data.user) throw error ?? new Error('sign-in-failed');
  return toUser(data.user);
}

let phoneCheck: Promise<boolean> | null = null;
/**
 * 手机号登录要在 Supabase 后台打开短信服务才显示（读 /auth/v1/settings），或 VITE_PHONE_LOGIN=1。
 * 第七轮 x14 x17 x5（fix14 K8）：开发预览不再自动显示手机号，和正式站、官网、条款（Apple、Google、邮箱）一致；要试手机号流程设 VITE_PHONE_LOGIN=1。
 */
export function phoneLoginReady(): Promise<boolean> {
  if (CLOUD.phoneLogin) return Promise.resolve(true);
  if (DEV_ACCOUNTS || !accountsReady()) return Promise.resolve(false);
  phoneCheck ??= fetch(`${CLOUD.supabaseUrl.replace(/\/$/, '')}/auth/v1/settings`, { headers: { apikey: CLOUD.supabaseAnonKey } })
    .then((r) => (r.ok ? r.json() : null))
    .then((s: { external?: { phone?: boolean } } | null) => !!s?.external?.phone)
    .catch(() => { phoneCheck = null; return false; }); // 没问到的不记着，下回打开再问
  return phoneCheck;
}

export async function sendPhoneCode(phone: string) {
  if (DEV_ACCOUNTS) return;
  const { error } = await (await supabase()).auth.signInWithOtp({ phone, options: { shouldCreateUser: true, channel: 'sms' } });
  if (error) throw error;
}

export async function verifyPhoneCode(phone: string, code: string): Promise<CloudUser> {
  if (DEV_ACCOUNTS) return devCode(code), devSignIn(null, 'phone', phone);
  const { data, error } = await (await supabase()).auth.verifyOtp({ phone, token: code.trim(), type: 'sms' });
  if (error || !data.user) throw error ?? new Error('sign-in-failed');
  return toUser(data.user);
}

export async function signOutAccount() {
  if (DEV_ACCOUNTS) {
    localStorage.removeItem(DEV_KEY);
    return changed();
  }
  try {
    await (await supabase()).auth.signOut();
  } catch {
    /* 本机照样退出 */
  }
}

/** 删除账号及服务器上为它存的一切（问卦的 edge function delete-account；App Store 5.1.1(v)）。 */
export async function deleteAccount() {
  if (DEV_ACCOUNTS) return signOutAccount();
  const sb = await supabase();
  const { error } = await sb.functions.invoke('delete-account', { body: {} });
  if (error) throw error;
  await sb.auth.signOut().catch(() => undefined);
}
