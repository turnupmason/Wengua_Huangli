import './services/storage';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAccounts } from './services/accounts';
import { hasNativeBridge } from './services/platform';
import { haptic } from './services/haptic';
import { App, prepareFirstPage } from './ui/App';
// 选日子和今日共享布局，保留既有样式层叠顺序。
import './ui/pick.css';
import './almanac.css';
import './app.css';
import './account.css';
import { afterFirstView, backgroundDelay } from './services/startup';
import { hushKept } from './domain/fieldHelp';
import { firstShown, takeOver } from './services/first';
import { ios, iosSafari, keptParts, standalone } from './services/stays';
import './redesign.css';
// 手感：按下去的反应、撕页、盖章，压在各处样式之后
import './ui/feel.css';
// 选日与今日都用到这个按钮。分包单独带样式会让 Vite 等额外一次 CSS 往返才显示月历。
import './ui/AddToCalendar.css';

// 首屏常用字已在 app.css。完整字库的 unicode-range 样式表较大，不阻塞第一屏。
if (!document.documentElement.hasAttribute('data-local-fonts')) afterFirstView(() => {
  // 常用字还在加载时切入完整字库会短暂改变字宽，令同一句话反复换行。
  const load = () => { void import('./serif.css').catch(() => {}); };
  // 读取 fonts.ready 本身可能强制同步布局，留到首帧绘制后再做。
  const afterPaint = () => {
    if (document.fonts) void document.fonts.ready.then(load, load);
    else load();
  };
  requestAnimationFrame(() => window.setTimeout(afterPaint, 0));
});
startAccounts(import.meta.env.MODE === 'site');
if (hasNativeBridge()) {
  // 点通知打开的，一起来就跳到那一页：等首屏出完再认（慢网最多等 6 秒），会先看一阵今日页再突然换走
  void import('@capacitor/local-notifications').then(({ LocalNotifications: LN }) => LN.addListener('localNotificationActionPerformed', (a) => {
    const hash: unknown = a.notification.extra?.hash;
    if (typeof hash === 'string' && hash.startsWith('#/')) location.hash = hash;
  })).catch(() => {});
  afterFirstView(() => void import('./services/remind').then((m) => m.startRemind()));
  // 选中一格、一颗，轻轻震一下，和系统自带的转轮、开关一样；办成、没成各处自己震（services/haptic.ts）
  document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('[aria-pressed], [aria-selected], [role=radio], [role=switch], .alm-cell, input[type=checkbox], input[type=radio]')) haptic('tick'); }, true);
}
// 打开过「存到账号」的才下载、才联网（D-0041）
// 先把存着的话补判一遍（多半不用联网），像求助的原话才不会跟着存上去
afterFirstView(() => void hushKept().then((on) => { if (on) window.dispatchEvent(new Event('storage')); }).catch(() => {}).then(() => { if (keptParts().length) void import('./services/keepSync').then((m) => m.startKeep(), () => {}); }));

// 第八轮 U11（x12）：日课单竖排白底单用 U+2060 连字防拆，复制出来去掉这个隐形字符
const WJ = String.fromCharCode(0x2060); // 不断行的隐形连字符
document.addEventListener('copy', (e) => {
  const t = getSelection()?.toString() ?? '';
  if (!t.includes(WJ) || !e.clipboardData) return;
  e.clipboardData.setData('text/plain', t.replace(new RegExp(WJ, 'g'), ''));
  e.preventDefault();
});

// iOS 模拟器真 Safari 量首屏（只在开发服务器、地址带 ?fold= 时）
if (import.meta.env.DEV && /[?&]fold=/.test(location.search)) void import('./devFold');

// 离线外壳（public/sw.js，第三轮 M-02）：只在正式构建里注册，开发服务器不注册（免得缓存挡住热更新）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // 首屏出完、浏览器空闲就存其余栏目，断网时没进过的出日课、推算、典籍也打得开（第四轮 M-05、M-10）；
    // 第五轮 M-13（y4）：原来等 15 秒，看一眼就关的人存不上；改成空闲时（最多等 3 秒）
    const idle = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
    // 更新时 ready 可能先给旧版。新版接管后也要预存它自己的分包。
    let sent: ServiceWorker | null = null;
    const warm = (sw: ServiceWorker | null) => {
      if (!sw || sw === sent) return;
      sent = sw;
      afterFirstView(() => {
        // 先让出刚能切页的一小段时间给选日模块和用户点击。
        const delay = backgroundDelay(1200);
        if (delay === null) return;
        const queue = () => idle(() => { if (sw === sent) sw.postMessage('rest'); }, { timeout: 3000 });
        if (delay) window.setTimeout(queue, delay);
        else queue();
      });
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => warm(navigator.serviceWorker.controller));
    navigator.serviceWorker.ready.then((r) => warm(r.active));
  });
}

// 记下最后用的是手指（鼠标）还是键盘：手指点完不画焦点框（redesign.css html[data-ptr]）
addEventListener('pointerdown', () => { document.documentElement.dataset.ptr = ''; }, true);
addEventListener('keydown', () => { delete document.documentElement.dataset.ptr; }, true);

// 横滑的一排选项：左边还有的，左边也渐隐；滑到底了，右边不再压暗（2026-12-25 视觉总监 29）
document.addEventListener('scroll', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLElement) || !el.matches('.alm-groups, .alm-hol-btns, .dj-jump, .dj-guide-tabs')) return;
  el.style.setProperty('--fl', el.scrollLeft > 4 ? '24px' : '0px');
  if (el.scrollLeft + el.clientWidth > el.scrollWidth - 4) el.style.setProperty('--fr', '0px'); else el.style.removeProperty('--fr');
}, { capture: true, passive: true });

// 主样式下载失败时保留可操作的重试页，避免显示未排版的表单和隐藏导航。
// 分段 HTML 下模块可比样式结果先到。并行准备页面，只有主样式实际成功才接管重试界面。
function bootStyleReady() {
  const link = document.querySelector<HTMLLinkElement>('link[data-boot-css]');
  if (!link || link.dataset.ready) return true;
  return new Promise<boolean>(resolve => {
    // 个别浏览器或扩展可能吞掉 link 的 load。文档加载完成后用实际规则确认，
    // 不能仅凭出现了 link 就挂载未排版的界面。
    const check = () => {
      try {
        if (!link.disabled && link.sheet?.cssRules.length) resolve(true);
      } catch { /* 跨域样式仍以自身的 load / error 为准 */ }
    };
    link.addEventListener('load', () => resolve(true), { once: true });
    link.addEventListener('error', () => resolve(false), { once: true });
    if (document.readyState === 'complete') check();
    else window.addEventListener('load', check, { once: true });
  });
}

/**
 * iPhone 从主屏幕图标打开：网址 # 后面带着加图标那时存的东西，头一次先放进来再画页面（services/carry.ts）。
 * 图标记的是加的时候那一页，每次都先回今日；登录跳回来的（历史不止一页、带参数）不动。
 */
async function takeFirst() {
  if (!ios() || !standalone()) return;
  const z = /^#\/cunfen\?z=([\w-]+)$/.exec(location.hash)?.[1];
  if (z) await import('./services/carry').then((m) => m.takeCarried(z)).catch(() => {});
  else if (history.length > 1 || location.search) return;
  history.replaceState(null, '', '#/today');
}
// iPhone 的 Safari 不给 manifest：给了，图标就只开首页，存的带不过去（services/carry.ts）
if (!hasNativeBridge() && !iosSafari()) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: './manifest.webmanifest' }));

if (!document.documentElement.dataset.styleFailed) void Promise.all([takeFirst().then(prepareFirstPage), bootStyleReady()]).then(([, styled]) => {
  if (!styled || document.documentElement.dataset.styleFailed) return;
  const first = firstShown(), root = document.getElementById('root')!;
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  if (first) takeOver(root);
});
