/** 「存一份资料」的常驻一行，和 iPhone Safari 上只主动说一次的那句（D-0040 第三节）。规则出处：webkit.org/tracking-prevention「7-Day Cap on All Script-Writeable Storage」。 */
import { useEffect, useState } from 'react';
import { hasNativeBridge } from '../services/platform';
import { hasMine } from '../services/keep';
import { tidy } from './tidy';
import './keep.css';

const standalone = () => (navigator as { standalone?: boolean }).standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
/** iPad 的 Safari 自称 Macintosh，靠能不能多指触摸分。 */
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** iPhone、iPad 上用 Safari 开的网页（不是 App、不是主屏幕图标、不是微信和别的浏览器）。 */
export const iosSafari = () => !hasNativeBridge() && ios() && !standalone() && /Safari\//.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|GSA\/|MicroMessenger|QQ|Weibo|baidu|UCBrowser/i.test(navigator.userAgent);
const homeIcon = () => !hasNativeBridge() && ios() && standalone();
const TOLD = 'huangli.keep.told';
const told = () => { try { return localStorage.getItem(TOLD); } catch { return 'x'; } };

/** 「我的」里常驻的一行。 */
export const KeepLine = () => <a className="keep-line" href="#/cunfen">{tidy(iosSafari() ? '一周没来，Safari 会清掉这些。怎么留住' : '存一份、拿回来')}<span aria-hidden="true"> ›</span></a>;

/** 头一次存下东西说一次；刚从主屏幕图标打开、里面空的，说一次怎么拿回来。不挡路，点「知道了」或走开就没。 */
export function KeepTip() {
  const [show, setShow] = useState<'safari' | 'home' | ''>(() => (!told() && homeIcon() && !hasMine() ? 'home' : ''));
  useEffect(() => {
    if (told() || !iosSafari()) return;
    // 问过的事、梦存下时没有事件，所以隔几秒看一眼；说过就停
    const look = () => { if (told()) { window.clearInterval(t); return; } if (!document.hidden && hasMine()) { window.clearInterval(t); setShow('safari'); } };
    const t = window.setInterval(look, 3000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!show) return;
    try { localStorage.setItem(TOLD, '1'); } catch { /* 下次再说一遍 */ }
    if (location.hash.startsWith('#/cunfen')) return setShow(''); // 已经在看怎么办了
    const off = () => setShow('');
    window.addEventListener('hashchange', off);
    return () => window.removeEventListener('hashchange', off);
  }, [show]);
  if (!show) return null;
  return (
    <div className="keep-tip no-print" role="status">
      <p>{tidy(show === 'safari' ? '存好了。只是一周没来，Safari 会清掉网页存的东西，放到主屏幕就不会。' : '刚放到主屏幕？Safari 里存的要自己带过来。')}</p>
      <a href="#/cunfen">{show === 'safari' ? '怎么放' : '拿回来'}</a>
      <button type="button" onClick={() => setShow('')}>知道了</button>
    </div>
  );
}
