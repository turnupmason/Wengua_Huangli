/**
 * 账号与会员（迁自 Wengua_Meihua 的登录页与 MembershipSheet.tsx，只留黄历用得到的部分）。
 * 未登录：微信（只在装了微信的 iPhone 上）、Apple、Google、邮箱验证码（已设密码的账号可用密码，如上架审核账号）、手机号（Supabase 开了短信才显示，开发预览也不显示）。
 * 已登录：头像与称呼、会员状态与到期、开通（包年、包月）、恢复购买、管理订阅、退出登录、删除账号。
 * 问卦•黄历与问卦•梅花易数同一个问卦账号；会员分开（D-0009）：黄历会员只开黄历，梅花易数会员也能用黄历。
 *
 * 任何页面要打开它：openAccount('join')（例如会员锁上的「开通会员」）。
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { PICK_COUNT, type EntitlementAnswer } from '../domain/almanacShared';
import { APPROX_NOTE, HUANGLI_PRODUCTS, PAY_NOTE, TRIAL_NOTE, approxLocal, localRegion, priceText, type HuangliProductId } from '../domain/products';
import { accountsReady, LEGAL } from '../services/cloud';
import {
  DEV_ACCOUNTS,
  deleteAccount,
  displayName,
  isEmail,
  phoneLoginReady,
  sendEmailCode,
  sendPhoneCode,
  signInWith,
  signInWithPassword,
  signOutAccount,
  verifyEmailCode,
  verifyPhoneCode,
  type CloudUser,
} from '../services/accounts';
import type { EntitlementState } from '../services/entitlement';
import { isNative, signInWithAppleNative, signInWithWechatNative, wechatReady } from '../services/native';
import { purchaseProvider as store, type Offers } from '../services/store';
import { useCheckout } from '../services/checkout';
import { tidy } from './tidy';

export type AccountReason = 'account' | 'join';

// 网页版放在 wengualabs.com/huangli/app/：页脚与账号页底部给一个回官网的入口（第三轮 L-11：顶栏不放）；原生壳里不显示（本地开发也显示，方便看）。
// iOS 壳里页面是 capacitor://localhost，也叫 localhost，所以先认 http(s)。
export const ON_SITE = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && /(^|\.)wengualabs\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

/** 从任何页面打开账号页；'join' 表示是为开通会员来的。 */
export const openAccount = (reason: AccountReason = 'account') => window.dispatchEvent(new CustomEvent('huangli:open-account', { detail: reason }));

/** 推算页的项数（dianji/DianjiView.tsx TOOLS.length；那边是按需加载的，这里不引它，测试核对两边一致）。 */
export const TOOL_COUNT = 20;
const PERKS = [
  `按事选日：${PICK_COUNT} 件事，本月逐日吉凶与入选理由`,
  '婚嫁按双方生肖推算',
  '每一天为什么宜、为什么忌，逐条列出原文',
  '日课单：按用事筛日、比较候选',
  // 第八轮 S8：推算已有 TOOL_COUNT 项（推算页 TOOLS，tests/round8-share 核对数目），常用的放前面
  `推算 ${TOOL_COUNT} 项：八字合婚、起名、解梦、文昌位与考试、小六壬、出行看日子、本命与流年、做七排期等`,
  // fix16 E-24b：各书第一篇白话讲解免费试读，不算会员内容
  '典籍全文、全文检索与数据表',
];
// 第五轮：定稿要会员（出日课页锁卡、官网同一说法），免费的是先填委托资料、打印已定稿的单子；推算试用一句（D-15）
const FREE_NOTE = '免费照常可用：每日宜忌、冲煞、十二时辰、月历；日课委托资料可以先填好，已定稿的单子照常能打印；推算每项可免费试 1 次（解梦每天 1 次）。';
// 创始人 2026-12-07：黄历页面不出现梅花易数的内容（梅花易数会员照样可用，只是不在这里说）。
// 第六轮 D-11：「我家」、日课委托只存本机（与使用条款、隐私政策一致），只说会员随账号走。
// fix16 E-25：日课委托可以导出、导入带到新设备
// 第八轮 S9：说清在哪导出（「我家」卡片底下「换手机」那一栏；日课委托在日课单页「换新设备」那一栏；第九轮 U6 w10-T1：底栏早已叫「日课单」）
const SHARED = '会员跟着账号走，换设备登录照样能用。「我家」和日课委托只存在这台设备上：换设备前，「我家」在我家卡片底下「换手机」那一栏导出，日课委托在日课单页「换新设备」那一栏导出。';

/** 网页上按浏览器地区给「约合」本地货币参考价（第三轮 D-05）；原生 App 由商店直接显示本地价，用不到。 */
const FX_REGION = localRegion();

const day = (iso: string) => new Date(iso).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });

interface Props {
  reason: AccountReason;
  user: CloudUser | null | undefined;
  entitlement: { state: EntitlementState; detail: EntitlementAnswer | null; refresh: () => Promise<EntitlementAnswer | null> | void };
  onClose: () => void;
  /** 打开页面时就弹的（官网「开通会员」链接）：不放淡入动画（fix15 T1） */
  still?: boolean;
}

export function AccountSheet({ reason, user, entitlement, onClose, still }: Props) {
  const title = useId();
  const box = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      // 商店在账号面板外挂载收银台，键盘操作由最上层弹窗处理。
      if (e.defaultPrevented || (e.target instanceof Element && e.target !== document.body && !box.current?.contains(e.target))) return;
      if (e.key === 'Escape') return close.current();
      if (e.key !== 'Tab' || !box.current) return;
      // 登录方式和会员状态会改变可用控件，不能缓存上一次的首尾。
      const items = Array.from(box.current.querySelectorAll<HTMLElement>(
        'a[href], button, input, textarea, select, iframe, summary, [tabindex]'
      )).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
      if (!items.length) return;
      // WebKit 的默认 Tab 顺序可能略过链接，尤其是 details 中刚展开的入口。
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = i < 0 ? (e.shiftKey ? items.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      e.preventDefault();
      items[next].focus();
    };
    window.addEventListener('keydown', key);
    document.documentElement.classList.add('acct-open');
    return () => {
      window.removeEventListener('keydown', key);
      document.documentElement.classList.remove('acct-open');
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className={`acct-backdrop${still ? ' is-still' : ''}`} onClick={onClose}>
      <section ref={box} tabIndex={-1} className="acct" role="dialog" aria-modal="true" aria-labelledby={title} onClick={(e) => e.stopPropagation()}>
        <header className="acct-head">
          <h2 id={title}>{user ? '我的账号' : reason === 'join' ? '开通会员' : '登录问卦'}</h2>
          <button type="button" className="acct-x" onClick={onClose} aria-label="关闭">✕</button>
        </header>
        <div className="acct-body">
          {user === undefined ? (
            <p className="acct-muted">正在读取账号…</p>
          ) : user ? (
            <Account key={user.id} user={user} entitlement={entitlement} onDone={onClose} />
          ) : (
            <>
              {reason === 'join' && <Pitch />}
              <SignIn />
            </>
          )}
          {ON_SITE && <p className="acct-site"><a href="/">回官网</a></p>}
        </div>
      </section>
    </div>
  );
}

function requestedProduct() {
  const query = new URLSearchParams(location.hash.split('?')[1]);
  if (query.get('join') !== '1') return;
  const plan = query.get('plan');
  return HUANGLI_PRODUCTS.find(p => p.id === (plan === 'month' ? 'huangli.member.monthly' : plan === 'year' ? 'huangli.member.yearly' : ''));
}

/** 未登录、为开通而来：先说会员有什么，再登录。 */
function Pitch() {
  const requested = requestedProduct();
  return (
    <div className="acct-pitch">
      <ul className="acct-perks">{PERKS.map((p) => <li key={p}>{tidy(p)}</li>)}</ul>
      <p className="acct-pitch-price">{tidy(requested ? `已选${requested.label} · ${requested.price}，登录后确认` : priceText(FX_REGION))}</p>
      {!requested && approxLocal(HUANGLI_PRODUCTS[1].price, FX_REGION) && <p className="acct-muted">{tidy(APPROX_NOTE)}</p>}
      <p className="acct-muted">{tidy(TRIAL_NOTE)}</p>
      <p className="acct-muted">{tidy(PAY_NOTE)}</p>
      <Refund />
    </div>
  );
}

// ---------------------------------------------------------------- 登录

type Step = { via: 'email'; sent: boolean } | { via: 'password' } | { via: 'phone'; sent: boolean };

const COUNTRIES = [
  ['+86', '中国大陆'],
  ['+852', '中国香港'],
  ['+853', '中国澳门'],
  ['+886', '中国台湾'],
  ['+1', '美国／加拿大'],
  ['+65', '新加坡'],
  ['+60', '马来西亚'],
  ['+44', '英国'],
  ['+61', '澳大利亚'],
  ['+81', '日本'],
] as const;

/** 退款一行（D-0023 第 30 点）。 */
const Refund = () => (
  <p className="acct-fine">{tidy(["退款规则见", <a href={LEGAL.terms + '#refund'} target="_blank" rel="noreferrer">使用条款</a>, "。"])}</p>
);

function BillingHelp() {
  return (
    <details className="acct-help">
      <summary tabIndex={0}>取消续费与申请退款</summary>
      <p>{tidy('取消续费只会停止下期扣款，退款需要另行申请。')}</p>
      {!isNative() && <p>{tidy(['网页购买可在「管理订阅」取消续费。申请退款请把订单号和扣款日期发到客服邮箱，请勿发送卡号或验证码。', <a className="acct-email" href="mailto:support@wengualabs.com?subject=问卦黄历退款申请">support@wengualabs.com</a>])}</p>}
      <p>{tidy(['App Store 购买请在 Apple 账户的「订阅」中取消续费，退款请', <a href="https://reportaproblem.apple.com/" target="_blank" rel="noreferrer">向 Apple 申请</a>, '。'])}</p>
      <Refund />
    </details>
  );
}

function SignIn() {
  const [step, setStep] = useState<Step>({ via: 'email', sent: false });
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [country, setCountry] = useState('+86');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [phoneOn, setPhoneOn] = useState(false);
  const [wxOn, setWxOn] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    void phoneLoginReady().then(setPhoneOn);
    void wechatReady().then(setWxOn);
  }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!accountsReady() && !DEV_ACCOUNTS) {
    return <p className="acct-note">{tidy("账号服务尚未接入，暂时不能登录。每日宜忌、月历照常免费可用。")}</p>;
  }
  const e164 = `${country}${phone.replace(/\D/g, '').replace(/^0+/, '')}`;
  const run = async (action: () => Promise<string | null>, failed: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const ok = await action();
      if (ok) setNote({ text: ok });
    } catch {
      setNote({ text: failed, bad: true });
    } finally {
      setBusy(false);
    }
  };
  // iOS 壳：Apple 用原生登录；Google 网页跳转回不到 App，不显示（native.ts）。
  const social = (m: 'apple' | 'google') => run(async () => (await (isNative() && m === 'apple' ? signInWithAppleNative() : signInWith(m)), null), '登录未完成，请重试。');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step.via === 'password') {
      if (!isEmail(email)) return setNote({ text: '邮箱地址好像不对，再看一下。', bad: true });
      return run(async () => (await signInWithPassword(email, password), null), '邮箱或密码不对，再试一次。');
    }
    if (step.via === 'email') {
      if (!isEmail(email)) return setNote({ text: '邮箱地址好像不对，再看一下。', bad: true });
      if (!step.sent)
        return run(async () => {
          await sendEmailCode(email);
          setStep({ via: 'email', sent: true });
          setWait(60);
          return '验证码已发到这个邮箱，请查收。';
        }, '验证码没发出去，请稍后再试。');
      if (code.length !== 6) return setNote({ text: '请填六位验证码。', bad: true });
      return run(async () => (await verifyEmailCode(email, code), null), '验证码不对或已过期，请重新获取。');
    }
    if (!/^\+\d{7,15}$/.test(e164)) return setNote({ text: '手机号码好像不对，再看一下区号和位数。', bad: true });
    if (!step.sent)
      return run(async () => {
        await sendPhoneCode(e164);
        setStep({ via: 'phone', sent: true });
        setWait(60);
        return '验证码已用短信发到这个号码，请查收。';
      }, '验证码没发出去，请稍后再试。');
    if (code.length !== 6) return setNote({ text: '请填六位验证码。', bad: true });
    return run(async () => (await verifyPhoneCode(e164, code), null), '验证码不对或已过期，请重新获取。');
  };
  const resend = () =>
    run(async () => {
      await (step.via === 'phone' ? sendPhoneCode(e164) : sendEmailCode(email));
      setWait(60);
      setCode('');
      return '已重新发送。';
    }, '验证码没发出去，请稍后再试。');
  const switchTo = (s: Step) => {
    setStep(s);
    setCode('');
    setNote(null);
  };
  const sent = step.via !== 'password' && step.sent;

  return (
    <div className="acct-signin">
      <p className="acct-lede">{tidy(SHARED)}</p>
      <div className="acct-social">
        {/* 第四轮 D-06（k16）：大陆用不了 Google，开了手机号登录就排在 Apple、Google 前面 */}
        {phoneOn && (
          <button type="button" className="acct-phone-btn" aria-pressed={step.via === 'phone'} onClick={() => switchTo({ via: 'phone', sent: false })}>
            手机号登录
          </button>
        )}
        {wxOn && (
          <button type="button" className="acct-wechat" disabled={busy} onClick={() => run(async () => (await signInWithWechatNative(), null), '微信登录未完成，请重试。')}>
            微信登录
          </button>
        )}
        <button type="button" className="acct-apple" disabled={busy} onClick={() => social('apple')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" /></svg>
          通过 Apple 登录
        </button>
{!isNative() && (
        <button type="button" className="acct-google" disabled={busy} onClick={() => social('google')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z" /><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9C3.9 20.6 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.9z" /><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" /></svg>
          使用 Google 登录
        </button>
        )}
      </div>
      {/* 已经是邮箱登录（表单就在下面）时不再放一颗像按钮的「邮箱登录」：点了只是聚焦输入框，看着像还要再点一步 */}
      {!sent && step.via !== 'email' && <button className="acct-email-link" type="button" disabled={busy} onClick={() => {
        switchTo({ via: 'email', sent: false });
        requestAnimationFrame(() => document.getElementById('acct-email')?.focus());
      }}>邮箱登录</button>}
      <form className="acct-form" onSubmit={submit} noValidate>
        {step.via === 'phone' ? (
          <div className="acct-phone">
            <label className="sr" htmlFor="acct-country">国家或地区</label>
            <select id="acct-country" value={country} onChange={(e) => setCountry(e.target.value)} disabled={sent}>
              {COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n} {c}</option>)}
            </select>
            <label className="sr" htmlFor="acct-tel">手机号码</label>
            <input id="acct-tel" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="手机号码" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={sent} />
          </div>
        ) : (
          <>
            <label className="sr" htmlFor="acct-email">邮箱地址</label>
            <input id="acct-email" type="email" inputMode="email" autoComplete="email" placeholder="邮箱地址" value={email} onChange={(e) => setEmail(e.target.value)} disabled={sent} />
          </>
        )}
        {step.via === 'password' && (
          <div className="acct-pw">
            <label className="sr" htmlFor="acct-pw">密码</label>
            <input id="acct-pw" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="acct-link" onClick={() => setShowPw(!showPw)}>{showPw ? '隐藏' : '显示'}</button>
          </div>
        )}
        {sent && (
          <>
            <label className="sr" htmlFor="acct-code">六位验证码</label>
            <input id="acct-code" className="acct-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="六位验证码" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          </>
        )}
        <button type="submit" className="acct-primary" disabled={busy}>
          {busy ? '请稍候…' : step.via === 'password' || sent ? '登录' : '获取验证码'}
        </button>
        {sent && (
          <p className="acct-row">
            <button type="button" className="acct-link" disabled={busy || wait > 0} onClick={resend}>{wait > 0 ? `重新获取（${wait} 秒）` : '重新获取'}</button>
            <button type="button" className="acct-link" onClick={() => switchTo({ via: step.via, sent: false })}>{step.via === 'phone' ? '换个号码' : '换个邮箱'}</button>
          </p>
        )}
        {note && <p className={`acct-note${note.bad ? ' is-bad' : ''}`} role={note.bad ? 'alert' : 'status'}>{tidy(note.text)}</p>}
        {DEV_ACCOUNTS && <p className="acct-dev">{tidy("开发预览（未配账号服务）：本机假账号，验证码填 000000。")}</p>}
      </form>
      <p className="acct-row acct-alt">
        {step.via === 'phone' && sent && <button type="button" className="acct-link" onClick={() => switchTo({ via: 'email', sent: false })}>邮箱验证码登录</button>}
        {step.via !== 'password' && <button type="button" className="acct-link" onClick={() => switchTo({ via: 'password' })}>已设过密码的账号，用密码登录</button>}
      </p>
      <p className="acct-fine">
        首次登录会自动建立问卦账号，不用另设密码。登录即表示同意<a href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a>与<a href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a>。
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- 已登录

const PROVIDER: Record<string, string> = { wechat: '微信登录', apple: '通过 Apple 登录', google: 'Google 账号', email: '邮箱账号', phone: '手机号账号' };

function Account({ user, entitlement, onDone }: { user: CloudUser; entitlement: Props['entitlement']; onDone: () => void }) {
  const { state, detail, refresh } = entitlement;
  const member = state === 'member';
  const checkout = useCheckout(user.id, member, refresh);
  const [working, setBusy] = useState(false);
  const busy = working || !!checkout.busy;
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [offers, setOffers] = useState<Offers | null>(null);
  const [attempt, setAttempt] = useState(0);
  const needsOffers = state === 'free' && !checkout.pending && !!store.offers;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [manageable, setManageable] = useState(false);
  useEffect(() => {
    let live = true;
    void store.manageable?.().then(m => live && setManageable(m)).catch(() => {});
    return () => { live = false; };
  }, [user.id, member, checkout.pending]);
  useEffect(() => {
    if (!needsOffers || !store.offers) return;
    let live = true;
    setOffers(null);
    // 网络不回包时仍能重试。重试后上一轮的迟到结果不能覆盖新价格。
    const timer = window.setTimeout(() => { if (live) setOffers({}); }, 12000);
    const done = (value: Offers) => {
      window.clearTimeout(timer);
      if (live) setOffers(value);
    };
    void store.offers().then(done, () => done({}));
    return () => { live = false; window.clearTimeout(timer); };
  }, [needsOffers, attempt]);
  const unavailable = (id: HuangliProductId) => needsOffers && !offers?.[id];
  const missing = needsOffers && offers !== null && HUANGLI_PRODUCTS.some(p => !offers[p.id]);
  // 官网标价为美元，拿到商店当地报价后，只按它的币种说明扣款。
  const usd = !needsOffers || (!!offers && Object.values(offers).length > 0 && Object.values(offers).every(o => o?.currency === 'USD'));
  const preferred = requestedProduct();
  const plan = detail?.plan ?? null;
  const price = (id: HuangliProductId) => {
    const own = offers?.[id]?.price;
    const p = HUANGLI_PRODUCTS.find((x) => x.id === id)!;
    if (!own) return p.price;
    return own.includes('/') ? own : `${own} / ${id.endsWith('yearly') ? '年' : '月'}`;
  };
  // 未取得账号资格时，不承诺试用。
  const trial = (id: HuangliProductId) => offers?.[id]?.trialDays ?? 0;
  const perform = async (action: () => Promise<string | null>, failed: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const text = await action();
      if (text) setNote({ text });
    } catch {
      setNote({ text: failed, bad: true });
    } finally {
      setBusy(false);
    }
  };
  const signOut = () => perform(async () => (await signOutAccount(), onDone(), null), '退出未完成，请重试。');
  const remove = () => perform(async () => (await deleteAccount(), onDone(), null), '暂时无法确认删除结果。请先核对账号状态，如有疑问请联系支持。');

  const name = displayName(user);
  const status =
    state === 'checking'
      ? '正在确认会员…'
      : state === 'error'
        ? '会员状态未取到'
        : !member
          ? checkout.pending ? '正在核对订阅' : '免费版'
          : `${plan === 'permanent' ? '永久会员' : plan === 'yearly' ? '年度会员' : plan === 'monthly' ? '月度会员' : '会员'}${detail?.until ? ` · 至 ${day(detail.until)}` : ''}`;

  return (
    <div className="acct-me">
      <div className="acct-who">
        {user.avatar ? <img className="acct-avatar" src={user.avatar} alt="" /> : <span className="acct-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>}
        <div>
          <p className="acct-name">{tidy(name)}</p>
          <p className="acct-muted">{tidy([user.email ?? user.phone ?? '', (user.email || user.phone) && ' · ', PROVIDER[user.provider] ?? '问卦账号'])}</p>
        </div>
      </div>

      <div className={`acct-status is-${state}`}>
        <p className="acct-status-line">
          {/* 小标和后面的字一样时（如只写「会员」）不重复显示 */}
          {(() => { const b = member ? '会员' : state === 'free' ? '免费' : state === 'error' ? '未取到' : '…'; return b === status || state === 'free' ? null : <span className="acct-badge">{b}</span>; })()}
          {status}
        </p>
        {state === 'error' && (
          <p className="acct-muted">
            免费内容照常可用。<button type="button" className="acct-link" onClick={refresh}>重试</button>
          </p>
        )}
      </div>

      {checkout.busy && <p className="acct-note" role="status">{checkout.busy === 'buy' ? '正在处理订阅，请勿重复提交。' : '正在核对购买记录…'}</p>}
      {!member && checkout.pending && (
        <div className="acct-pending">
          <p className="acct-note" role="status">{tidy(checkout.pending === 'unknown'
            ? '暂时无法确认开通结果。请先核对订阅记录，已付款请点「恢复购买」，不要重复付款。'
            : '已收到订阅记录，正在同步会员状态。请勿重复付款。若仍未开通，请点「恢复购买」。')}</p>
          <button type="button" className="acct-link" disabled={busy} onClick={checkout.dismiss}>已核对无有效订阅，返回套餐</button>
        </div>
      )}
      {member && checkout.restored && <p role="status" className="acct-note">已核对，当前账号的会员有效。</p>}
      {checkout.error && <p role="alert" className="acct-note is-bad">{tidy(checkout.error)}</p>}
      {checkout.message && <p role="status" className="acct-note">{tidy(checkout.message)}</p>}
      {state === 'free' && !checkout.pending && (
        <>
          <ul className="acct-perks">{PERKS.map((p) => <li key={p}>{tidy(p)}</li>)}</ul>
          <div className="acct-plans">
            {(['huangli.member.yearly', 'huangli.member.monthly'] as const).map((id) => {
              const p = HUANGLI_PRODUCTS.find((x) => x.id === id)!;
              return (
                <button key={id} type="button" className={`acct-plan${preferred?.id === id ? ' is-best' : ''}`} disabled={busy || !store.available || unavailable(id)} onClick={() => { setNote(null); void checkout.buy(id); }}>
                  {preferred?.id === id && <span className="acct-plan-tag">官网已选</span>}
                  <span className="acct-plan-name">{p.label}</span>
                  <span className="acct-plan-price">{unavailable(id) ? offers ? '暂不可用' : '正在查价…' : price(id)}</span>
                  {!unavailable(id) && approxLocal(price(id), FX_REGION) && <span className="acct-plan-sub">{approxLocal(price(id), FX_REGION)}</span>}
                  {!unavailable(id) && <span className="acct-plan-sub">{trial(id) > 0 ? `前 ${trial(id)} 天免费` : id.endsWith('yearly') ? '按年续费' : '按月续费'}</span>}

                </button>
              );
            })}
          </div>
          {missing && <p className="acct-muted" role="status">部分套餐暂时无法加载。<button className="acct-link" type="button" disabled={busy} onClick={() => setAttempt(n => n + 1)}>重新查价</button></p>}
          {!isNative() && (!needsOffers || (offers && !missing)) && approxLocal(price('huangli.member.yearly'), FX_REGION) && <p className="acct-fine">{tidy(APPROX_NOTE)}</p>}
          {!store.available && <p className="acct-note">{tidy(isNative() ? '暂时还不能开通，请稍后再来。' : '网页付款尚未接入，请稍后再来。')}</p>}
          {store.available && (!needsOffers || offers) && <p className="acct-fine">{tidy(missing ? '订阅按所选周期自动续费，可在订阅管理页取消。' : store.isTest ? '开发测试购买，不会扣款。' : `续费金额为 ${price('huangli.member.yearly')} 或 ${price('huangli.member.monthly')}，按所选周期自动续费。有免费试用时，试用结束后开始扣款。${isNative() ? '随时可在 iPhone「设置」› Apple 账户 ›「订阅」里取消。付款由 App Store 处理。' : '随时可在「管理订阅」里取消。付款由 Stripe 处理，我们看不到你的卡号。'}`)}</p>}
          <p className="acct-muted">{tidy("确认付款前请核对周期、币种、试用资格和首次扣款日，以付款确认页为准。")}</p>
          {!isNative() && <p className="acct-muted">{tidy(usd ? PAY_NOTE : '网页版可用银行卡、Apple Pay 或 Google Pay。付款方式和扣款币种以付款确认页为准，暂不支持微信支付和支付宝。')}</p>}
          <p className="acct-muted">{tidy(FREE_NOTE)}</p>
        </>
      )}

      {note && <p className={`acct-note${note.bad ? ' is-bad' : ''}`} role={note.bad ? 'alert' : 'status'}>{tidy(note.text)}</p>}

      <div className="acct-actions">
        {store.available && <button type="button" className="acct-ghost" disabled={busy} onClick={() => { setNote(null); void checkout.restore(); }}>恢复购买</button>}
        {/* 付了款但服务器还没认成会员时也要能取消：商店里有订阅就给入口 */}
        {store.manage && (manageable || (!!checkout.pending && !isNative()) || (member && detail?.source === 'huangli' && plan !== 'permanent')) && <button type="button" className="acct-ghost" disabled={busy} onClick={() => void perform(async () => { await store.manage!(); return null; }, '未能打开管理页面，请从原购买渠道管理或取消订阅。')}>管理订阅</button>}
        <button type="button" className="acct-ghost" disabled={busy} onClick={signOut}>退出登录</button>
      </div>

      <BillingHelp />
      <p className="acct-legal">
        <a href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a>
        <span aria-hidden="true"> · </span>
        <a href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a>
        <span aria-hidden="true"> · </span>
        <button type="button" className="acct-link is-danger" onClick={() => setConfirmDelete(true)}>删除账号</button>
      </p>
      {confirmDelete && (
        <div className="acct-confirm" role="alertdialog" aria-label="删除账号">
          <p>{tidy("删除后，这个问卦账号及其所有记录、购买与会员一并删除，无法恢复。开着的订阅请先在「管理订阅」里取消。")}</p>
          <p className="acct-row">
            <button type="button" className="acct-danger" disabled={busy} onClick={remove}>确认删除</button>
            <button type="button" className="acct-ghost" onClick={() => setConfirmDelete(false)}>取消</button>
          </p>
        </div>
      )}
    </div>
  );
}
