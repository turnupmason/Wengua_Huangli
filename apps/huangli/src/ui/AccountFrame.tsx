import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { EntitlementAnswer } from '../domain/almanacShared';
import type { CloudUser } from '../services/accounts';
import type { EntitlementState } from '../services/entitlement';

export type AccountReason = 'account' | 'join';

// 网页版放在 wengualabs.com/huangli/app/：页脚与账号页底部给一个回官网的入口（第三轮 L-11：顶栏不放）；原生壳里不显示（本地开发也显示，方便看）。
// iOS 壳里页面是 capacitor://localhost，也叫 localhost，所以先认 http(s)。
export const ON_SITE = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && /(^|\.)wengualabs\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

/** 从任何页面打开账号页；'join' 表示是为开通会员来的。 */
export const openAccount = (reason: AccountReason = 'account') => window.dispatchEvent(new CustomEvent('huangli:open-account', { detail: reason }));

export interface AccountProps {
  reason: AccountReason;
  user: CloudUser | null | undefined;
  entitlement: { state: EntitlementState; detail: EntitlementAnswer | null; refresh: () => Promise<EntitlementAnswer | null> | void };
  onClose: () => void;
  /** 打开页面时就弹的（官网「开通会员」链接）：不放淡入动画（fix15 T1） */
  still?: boolean;
}

// 外框与关闭操作同步挂载。登录表单和购买逻辑尚未下载时，键盘和返回键也可用。
/** 弹层开着时，状态栏、Safari 底栏跟着变色；还原时调返回的那个。所有盖住整屏的弹层都调这一处，颜色在 app.css 的 .edge-dim。
 * 旧 iOS 看 theme-color；iOS 26 的 Safari 不看它，只取贴着屏幕边的 fixed 元素的底色（盖满整屏的、半透明的不算），没有才取页面背景，所以上下各贴一条不透明的。 */
export function dimBar() {
  const m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), was = m?.content;
  if (m) m.content = '#7c7a74'; // 遮罩（23,21,17 的 55%）盖在 #f8f5ec 上
  const edges = ['', ' is-foot'].map((x) => { const e = document.createElement('i'); e.className = `edge-dim${x}`; e.setAttribute('aria-hidden', 'true'); return document.body.appendChild(e); });
  return () => { edges.forEach((e) => e.remove()); if (m) m.content = was!; };
}

export function AccountFrame({ reason, user, entitlement, onClose, still, children }: AccountProps & { children: ReactNode }) {
  const title = useId();
  const box = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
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
    const lit = dimBar();
    return () => {
      lit();
      window.removeEventListener('keydown', key);
      document.documentElement.classList.remove('acct-open');
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className={`acct-backdrop${still ? ' is-still' : ''}`} onClick={onClose}>
      <section ref={box} tabIndex={-1} className="acct" role="dialog" aria-modal="true" aria-labelledby={title} onClick={(e) => e.stopPropagation()}>
        <header className="acct-head">
          <h2 id={title}>{reason === 'join' && entitlement.state !== 'member' ? '开通会员' : user ? '我的账号' : '登录问卦'}</h2>
          <button type="button" className="acct-x" onClick={onClose} aria-label="关闭">✕</button>
        </header>
        <div className="acct-body">
          {children}
          {/* 设计复审 g3-34：登录单（未登录）不放离开网站的链接，页脚已有；账号页保留 */}
          {ON_SITE && user && entitlement.state !== 'free' /* 底下是开通那一条，页脚已有这个链接 */ && <p className="acct-site"><a href="/">回官网</a></p>}
        </div>
      </section>
    </div>
  );
}
