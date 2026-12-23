/** 「存一份资料」的常驻一行，和 iPhone Safari 上只主动说一次的那句（D-0040 第三节）。规则出处：webkit.org/tracking-prevention「7-Day Cap on All Script-Writeable Storage」。 */
import { useEffect, useState } from 'react';
import type { IcsDay } from '../domain/ics';
import { hasNativeBridge } from '../services/platform';
import { startCarry } from '../services/carry';
import { hasMine } from '../services/keep';
import { ios, iosSafari, standalone } from '../services/stays';
import { CalendarButton } from './AddToCalendar';
import { tidy } from './tidy';
import './keep.css';

export { iosSafari };
const homeIcon = () => !hasNativeBridge() && ios() && standalone();
const TOLD = 'huangli.keep.told';
const told = () => { try { return localStorage.getItem(TOLD); } catch { return 'x'; } };

/**
 * 刚存下的那一行旁边说清（D-0042 第二节末、30 天验收 r02-2、L01-2：底下那句没人看见）：只在 iPhone 网页、没放到主屏幕时有，点「知道了」才不再说。
 * cal：这样东西能放进手机日历的，给日子；不用说清掉的地方，就只剩日历这一颗按钮。App 里不用它，有提醒。
 */
export function KeepNote({ cal }: { cal?: { label?: string; name: string; days: () => IcsDay[] | Promise<IcsDay[]> } }) {
  const [on, setOn] = useState(() => iosSafari() && told() !== 'ok');
  if (!on) return cal ? <CalendarButton label="放进手机日历" {...cal} /> : null;
  return (
    <div className="keep-note no-print" role="note">
      <p>{tidy('iPhone 上 7 天没打开网页，这些可能会被清掉。')}{tidy(cal ? '放进手机日历，日子还在；加到主屏幕，存的全都在。' : '加到主屏幕就不会，存的一起带过去。')}</p>
      <div>{cal && <CalendarButton label="放进手机日历" {...cal} />}<a href="#/cunfen">怎么加到主屏幕<span aria-hidden="true"> ›</span></a>
        <button type="button" onClick={() => { try { localStorage.setItem(TOLD, 'ok'); } catch { /* 下次再说 */ } setOn(false); }}>知道了</button></div>
    </div>
  );
}

const seen = () => [...document.querySelectorAll('.keep-note')].some((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 84; });

/** 「我的」里常驻的一行。 */
export const KeepLine = () => <a className="keep-line" href="#/cunfen">{tidy(iosSafari() ? '一周没来，Safari 会清掉这些。怎么留住' : '存一份、拿回来')}<span aria-hidden="true"> ›</span></a>;

/** 填生日的表下面：以前填过、回来却是空的，多半是 Safari 清掉的（30 天验收 N11-1）。 */
export const LostLine = () => <a className="keep-line" href="#/cunfen">以前填过，现在没了？<span aria-hidden="true"> ›</span></a>;

/** 头一次存下东西说一次；刚从主屏幕图标打开、里面空的，说一次怎么拿回来。不挡路，点「知道了」或走开就没。 */
export function KeepTip() {
  const [show, setShow] = useState<'safari' | 'home' | ''>(() => (!told() && homeIcon() && !hasMine() ? 'home' : ''));
  useEffect(() => { void startCarry(); }, []);
  useEffect(() => {
    if (told() || !iosSafari()) return;
    // 问过的事、梦存下时没有事件，所以隔几秒看一眼；说过就停
    const look = () => { if (told()) { window.clearInterval(t); return; } if (!document.hidden && hasMine() && !seen() /* 存下的那一行旁边已经在说，而且看得见 */) { window.clearInterval(t); setShow('safari'); } };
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
      <p>{tidy(show === 'safari' ? '存好了。只是一周没来，Safari 会清掉网页存的东西；加到主屏幕就不会，存的一起带过去。' : '在 Safari 里存过东西？可以拿回来。')}</p>
      <a href="#/cunfen">{show === 'safari' ? '怎么加' : '拿回来'}</a>
      <button type="button" onClick={() => setShow('')}>知道了</button>
    </div>
  );
}
