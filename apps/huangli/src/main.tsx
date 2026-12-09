import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAccounts } from './services/accounts';
import { App } from './ui/App';
import './almanac.css';
import './app.css';
import './account.css';

startAccounts();

// 离线外壳（public/sw.js，第三轮 M-02）：只在正式构建里注册，开发服务器不注册（免得缓存挡住热更新）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // 首屏出完、浏览器空闲就存其余栏目，断网时没进过的出日课、推算、典籍也打得开（第四轮 M-05、M-10）；
    // 第五轮 M-13（y4）：原来等 15 秒，看一眼就关的人存不上；改成空闲时（最多等 3 秒）
    const idle = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
    navigator.serviceWorker.ready.then((r) => idle(() => r.active?.postMessage('rest'), { timeout: 3000 }));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
