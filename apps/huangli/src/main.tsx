import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAccounts } from './services/accounts';
import { App } from './ui/App';
import './almanac.css';
import './app.css';
import './account.css';
// 思源宋体（按字分片，只下载页面用到的字）：iPhone 没有宋体，不载入就退成黑体（改版评审第 1 条）
import '@fontsource/noto-serif-sc/400.css';
import '@fontsource/noto-serif-sc/600.css';
import '@fontsource/noto-serif-sc/900.css';
import './redesign.css';

startAccounts();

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
      idle(() => { if (sw === sent) sw.postMessage('rest'); }, { timeout: 3000 });
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => warm(navigator.serviceWorker.controller));
    navigator.serviceWorker.ready.then((r) => warm(r.active));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
