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
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
