/** 「存一份资料」的常驻一行，和 iPhone Safari 上只主动说一次的那句（D-0040 第三节）。规则出处：webkit.org/tracking-prevention「7-Day Cap on All Script-Writeable Storage」。 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { nowClock } from '../domain/almanacShared';
import { ZANG_EV } from '../domain/calendarShare';
import { PAD } from '../domain/products';
import type { IcsDay } from '../domain/ics';
import { hasNativeBridge } from '../services/platform';
import { openDates } from '../services/homeLine';
import { addedWhat, hasMine, markCount, sinceSaved } from '../services/keep';
import { ios, iosSafari, keptParts, safariWeb, standalone, CLEARED } from '../services/stays';
export { CLEARED };
import { CalendarButton } from './AddToCalendar';
import { bare } from './shelf';
import { tidy, tidyUser, withGo } from './tidy';
import './keep.css';

export { iosSafari };
export const homeIcon = () => !hasNativeBridge() && ios() && standalone();
const TOLD = 'huangli.keep.told';
const told = () => { try { return localStorage.getItem(TOLD); } catch { return 'x'; } };

/**
 * 刚存下的那一行旁边说清（D-0042 第二节末、30 天验收 r02-2、L01-2：底下那句没人看见）：只在 iPhone 网页、没放到主屏幕时有，点「知道了」才不再说。
 * cal：这样东西能加到日历的，给日子，按钮排在这句前面，under 紧跟着按钮；不用说清掉的地方，就只剩这两样。App 里不用它，有提醒。
 * 打开过两次、都见着了的，收成「我的」里那一行；当天有定好的事不出，让他先看那件事（N01-18）。
 */
const TIMES = 'huangli.keep.n';
/** 「打开过几次/那时存了几样」。 */
const read = () => { try { return (localStorage.getItem(TIMES) ?? '').split('/').map((x) => Number(x) || 0); } catch { return [0]; } };
const times = () => read()[0] ?? 0;
/** 后来又存了新东西：最舍不得的多半是后来存的，再说一次（p05-新2）。 */
const grown = () => markCount() > (read()[1] ?? markCount());
let counted = false; // 一次打开只算一回
export function KeepNote({ cal, under, line = false }: { /** 只要一句话的（小六壬页尾，清单二中 61） */ line?: boolean; under?: ReactNode; cal?: { auto?: boolean; label?: string; name: string; says?: string; days: () => IcsDay[] | Promise<IcsDay[]>; done?: () => void } }) {
  const [on, setOn] = useState(() => { const { day } = nowClock(); return safariWeb() /* 电脑上的 Safari 也会清（p34-L4） */ && told() !== 'ok' && !openDates(day).some((x) => x.date === day); });
  const [brief] = useState(() => line || times() >= 2), [more] = useState(grown);
  useEffect(() => { if (!on || counted) return; counted = true; try { localStorage.setItem(TIMES, `${times() + 1}/${markCount()}`); } catch { /* 下次照旧说全 */ } }, [on, brief]);
  // 同一屏上面已经说过的，这里不再说一遍（r22f-6、r04f-9）
  const box = useRef<HTMLDivElement>(null), [dup, setDup] = useState(false);
  useLayoutEffect(() => { setDup([...document.querySelectorAll('.keep-note, .keep-line')].findIndex((x) => !!box.current?.contains(x)) > 0); }, [on, brief]);
  const put = cal ? <><CalendarButton label="加到日历" {...cal} />{under}</> : null;
  if (on && brief && !dup) return !cal && !more && times() > 5 ? null /* 天天一字不差（r06-N7、r08-N8）；「我的」里一直有 */ : <div ref={box} style={{ display: 'contents' }}>{put}<KeepLine /></div>;
  if (!on || dup) return put;
  return (<>
    {put}
    <div ref={box} className="keep-note no-print" role="note">
      <p>{tidy(`${CLEARED}。${!ios() ? '存一份在电脑里，随时找回来。' : cal ? '加到日历，日子还在；加到主屏幕，存的全都在。' : '加到主屏幕就不会，存的一起带过去。'}`) /* 两句一起排，头一句句尾不先折行（N16i-P2） */}</p>
      <div><a href="#/cunfen"><span>{ios() ? '怎么加到主屏幕' : '存一份'}<span className="go" aria-hidden="true"> ›</span></span></a>
        <button type="button" onClick={() => { try { localStorage.setItem(TOLD, 'ok'); } catch { /* 下次再说 */ } setOn(false); }}>知道了</button></div>
    </div>
  </>);
}

/** 刚记下一样，旁边就能再存一份（N37：换手机，上回存的那份里没有刚记的忌日）。Safari 里有 KeepNote 说，账号里自己会存，都不出。 */
export function KeepAgain({ what }: { what: string }) {
  const [msg, setMsg] = useState(''), [had] = useState(sinceSaved);
  if (safariWeb() || keptParts().includes('home')) return null;
  if (msg) return <p role="status">{tidyUser(msg)}</p>;
  return <button type="button" className="next-link" onClick={() => void import('./KeepPanel').then((m) => m.saveAll()).then((ok) => { if (ok) setMsg(`存好了，${what}也在里面。${had ? '' : `换了${PAD ? '设备' : '手机'}，在「我的」最底下「存一份资料」里选它。`}`); })}><span>{withGo(had ? '再存一份，换手机不丢' : '存一份，换手机不丢')}</span></button>;
}

const seen = () => [...document.querySelectorAll('.keep-note')].some((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 84; });

/** 该存一份的缘故：上次存过以后又添了、Safari 会清掉；没有的是空的。「我的」里常驻的一行也说这句。 */
export const keepSay = () => (sinceSaved()?.n ? `上次存过以后，${addedWhat()}有添改，再存一份` : safariWeb() ? CLEARED : '');
/** 前半句说缘故，只给末了能点的那几个字画线。 */
const Line = ({ say }: { say: string }) => { const [, why, act] = /^(.*[，。])?(.+)$/.exec(say)!, end = /(?:找回来|怎么留住)$/.exec(act)?.[0] ?? ''; return <a className="keep-line" href="#/cunfen"><span>{why && tidy(why)}<u>{act.slice(0, act.length - end.length)}{end && <span className="alm-nw">{end}</span>}</u><span className="go" aria-hidden="true"> ›</span></span></a>; };
export const KeepLine = () => { const say = keepSay(); return <Line say={say === CLEARED ? `${CLEARED}。${ios() ? '加到主屏幕就不会' : '怎么留住'}` : say || '存一份资料'} />; };

/** 填生日那张表最后一行、iPhone 的 Safari 里「我的日子」那几行末尾：以前填过、回来却是空的——网页多半是 Safari 清掉的（30 天验收 N11-1），App 多半是换了手机（N37-3）。什么都没存着才有；头一回来的也看得到，不说「没了」（r02-U、N29-6）。 */
export const LostLine = () => (hasMine() ? null : <Line say={hasNativeBridge() ? '换了手机？把以前存的找回来' : '以前存过的，在这里找回来'} />);


/** 屏幕下半截正有要填的格子：等填完再弹，不挡着（r40-7）。 */
const filling = () => [...document.querySelectorAll('main :is(input, select, textarea)')].some((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.bottom > window.innerHeight / 2 && r.top < window.innerHeight; });
/** 浮条会盖住要看的字的地方不出：正在看结论、读书、办丧事的页；今日页停在页顶的，让他先把第一屏看完。 */
const reading = () => { const h = location.hash; return /^#\/(tuisuan|dianji|pro)/.test(h) || ZANG_EV.has(new URLSearchParams(h.split('?')[1]).get('e') ?? '') || (/^#\/(today|$)|^$/.test(h) && window.scrollY < 60); };
/** 底下压着一行行的单子：等滑到空处再出，不盖住人家定好的日子。 */
const onRows = (r: DOMRect) => r.height > 0 && [...document.querySelectorAll('main li')].some((x) => { const k = x.getBoundingClientRect(); return k.height > 0 && k.top < r.bottom && k.bottom > r.top; });
/** 刚存下东西那一回说一次，几秒、一滑就收（D-0040 第三节「只说一次」）；只是打开来看、以前存过的，不出。刚从主屏幕图标打开、里面空的，说一次怎么找回来。 */
export function KeepTip() {
  const [show, setShow] = useState<'safari' | 'home' | ''>(() => (!told() && homeIcon() && !hasMine() ? 'home' : ''));
  useEffect(() => {
    let had = markCount(), hit = 0;
    if (told() || times() /* 存下的那一行旁边已经说过，不再弹一遍（N07-2） */ || !iosSafari()) return;
    // 问过的事、梦存下时没有事件，所以隔几秒看一眼；说过就停
    const look = () => {
      if (told() || times()) return window.clearInterval(t);
      const n = markCount();
      if (n <= had) { had = n; return; } // 没有新存的
      if (!document.hidden && !reading() && !filling() && !seen() && ++hit > 1 /* 刚存下那一眼，旁边那句可能还没出来，下一眼再定（N16-14） */) { window.clearInterval(t); setShow('safari'); }
    };
    const t = window.setInterval(look, 3000);
    return () => window.clearInterval(t);
  }, []);
  // 底下压着「加到日历」「分享这天」的先不出，滑到空处才出（05h-8）
  const box = useRef<HTMLDivElement>(null), [on, setOn] = useState(false), shown = useRef(false);
  useEffect(() => {
    if (!show) return;
    if (location.hash.startsWith('#/cunfen')) return setShow(''); // 已经在看怎么办了
    let slid = 0;
    const off = () => setShow(''), slide = () => { slid = Date.now(); if (shown.current && show === 'safari') off(); else setOn(false); }, look = () => setOn(Date.now() - slid > 250 && !!box.current && bare(box.current.getBoundingClientRect()) && !onRows(box.current.getBoundingClientRect()));
    look();
    const t = window.setInterval(look, 200);
    window.addEventListener('hashchange', off); window.addEventListener('scroll', slide, { passive: true });
    return () => { window.clearInterval(t); window.removeEventListener('hashchange', off); window.removeEventListener('scroll', slide); };
  }, [show]);
  useEffect(() => {
    if (!on) return;
    shown.current = true;
    try { localStorage.setItem(TOLD, '1'); } catch { /* 下次再说一遍 */ }
    const t = show === 'safari' ? window.setTimeout(() => { if (!box.current?.contains(document.activeElement)) setShow(''); }, 7000) : 0; // 和「撤回」那颗一样长
    return () => window.clearTimeout(t);
  }, [on, show]);
  if (!show) return null;
  return (
    <div ref={box} className="keep-tip no-print" role="status" style={on ? undefined : { visibility: 'hidden' }}>
      <p>{tidy(show === 'safari' ? '一周没来，Safari 会清掉你存的东西，加到主屏幕就不会。' : '在 Safari 里存过东西？可以找回来。')}</p>
      <a href="#/cunfen">{show === 'safari' ? '怎么留住' : '找回来'}</a>
      <button type="button" onClick={() => setShow('')}>知道了</button>
    </div>
  );
}
