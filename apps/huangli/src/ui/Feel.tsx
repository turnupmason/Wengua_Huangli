/**
 * 点了以后的回应，一处管全站（2026-12-23，创始人：使用感觉、反馈也是留人的要紧事）。首屏出完再下载。
 * 1. 「去掉」「删掉」点了就没：底栏上面冒一句，7 秒内能撤回。比对点之前、点之后的本机资料，不用每颗按钮各写一遍。
 * 2. 点一下跳出去一屏多的：给「回到刚才」，看得见 3 秒就收。
 *    「撤回」是底栏上面靠右的一颗；「回到刚才」是当中一颗小的，底下正好有要点的、有字就先不出，空了再出，点别处就收（2026-12-25）。在滑、有弹层、键盘时都先收着。
 * 3. 已经在这一页，再点底栏那一格：回到最上面（和系统自带的 App 一样）。
 * 点开就在下面展开的（填生日、说明、单子）：多半出在底栏后面，自己滚上来（r31h-5）。
 * 4. App 里：存下了震一下，没成震另一种（services/haptic.ts）。
 * 5. 点了没存下（存满了、浏览器不让存），那一处自己没说的，这里说一声（services/storage.ts）。
 */
import { useEffect, useState } from 'react';
import { haptic } from '../services/haptic';
import { kindOfKey } from '../services/keep';
import { NO_SAVE } from '../services/platform';
import { tidyUser } from './tidy';
import { clear, floor } from './shelf';
import './feel-more.css';

type Store = Record<string, string>;
const mine = (): Store => Object.fromEntries(Object.keys(localStorage).filter((k) => ['mine', 'near'].includes(kindOfKey(k) ?? '')).map((k) => [k, localStorage.getItem(k)!]));
/** 撤回以后，开着的页面自己重读。 */
const EVTS = ['picked', 'after', 'follow', 'family', 'gifts', 'shun', 'ta', 'drive', 'remind', 'jia'].map((x) => `huangli:${x}`).concat('storage');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SELECT = '[aria-pressed], [aria-selected], [role=radio], [role=switch]';
/** 同一路径里也有换页的：选日子换一件事、打开一份单子、打印预览。 */
const page = () => { const [p, q] = location.hash.split('?'), s = new URLSearchParams(q); return [p, s.get('e'), s.get('c'), s.get('print')].join(); };

/** 正在打字：键盘多半弹着，底栏也收了。 */
const typing = () => !!document.activeElement?.matches('input:not([type=checkbox], [type=radio], [type=range], [type=file], [readonly]), textarea, select');
/** 摆好；现在不该出来的（弹层铺满了、正在打字、有别的浮条、底下正好有要点的、有字）返回 false。「撤回」等不得，有别的浮条时摆在它上面。 */
function place(el: HTMLElement, undo: boolean): boolean {
  const { y, base, other } = floor(), it = el.querySelector('.feel-pill');
  if (!it || y < innerHeight / 2 || typing()) return false;
  el.style.bottom = `${base - y}px`; // 没变的不重写，页面不用重排
  return undo || (!other && clear(it.getBoundingClientRect()));
}

/**
 * 点完按钮没了、灰了，焦点就掉回页首，听读屏的以为没按上（盲审五 w20m-1、3）：送到原处补上来的那块；页面自己管了焦点的不动。
 * 去掉一样东西的，送到「撤回」上：焦点在里面，那一条不自己收。只有键盘、读屏、说话点的（detail 是 0，或焦点本来就在这颗上）才送，手指点的不动。
 */
function keepSpot(el: HTMLElement, off: boolean) {
  const chain: [Element, number][] = [];
  for (let c: Element = el; c.parentElement && c !== document.body; c = c.parentElement) chain.push([c.parentElement, [...c.parentElement.children].indexOf(c)]);
  for (const ms of [80, 700]) setTimeout(() => { // 700：现取的那块后到
    const a = document.activeElement;
    if (a && a !== document.body && a !== el && a !== el.closest('[role=dialog]')) return;
    if (el.isConnected && !(el as HTMLButtonElement).disabled && !el.closest('[inert]') && el.checkVisibility?.() !== false) return a === el ? undefined : el.focus({ preventScroll: true });
    const undo = off ? document.querySelector<HTMLElement>('.feel-box .feel-pill button') : null;
    const up = chain.find(([p]) => p.isConnected), to = undo ?? (up && ((up[0].children[Math.min(up[1], up[0].children.length - 1)] ?? up[0]) as HTMLElement));
    if (!to || to.matches('main, body, #root')) return;
    if (!to.matches('button:not(:disabled), a[href], input, select, textarea, [tabindex]')) to.tabIndex = -1;
    to.focus({ preventScroll: true });
  }, ms);
}

export function Feel() {
  const [gone, setGone] = useState<{ say: string; /** 撤不回来（后来又改过）给 false */ undo?: () => boolean; /** 又动了同一样东西：旧的「撤回」收掉（r21h-1） */ stale?: () => boolean } | null>(null);
  const [back, setBack] = useState<{ y: number; at: string } | null>(null);

  useEffect(() => {
    // 手快连点两下：头一下把那行去掉了、换了一页，第二下落在补上来的别的东西上（「去掉」会多删一行）。同一处紧跟着的、底下已经换了的，不算
    let prev: { el: Element; name: string; x: number; y: number; t: number } | null = null;
    const nameOf = (x: Element) => x.getAttribute('aria-label') || x.textContent!;
    const twice = (e: MouseEvent) => {
      const at = e.target as Element, el = at.closest?.('button, a, summary') ?? null;
      if (!e.detail) return; // 键盘按的
      const nav = prev?.el.isConnected && prev.el.matches('.alm-nav') ? prev.el as HTMLElement : null; // 连点 ‹ › 翻月，按钮自己挪走了的：接着算点它
      if (prev && e.timeStamp - prev.t < (nav ? 2500 /* 看一眼这个月再点下一下，隔一秒多 */ : 350) && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 12 && el !== prev.el && (!el || nameOf(el) !== prev.name)) {
        prev.t = e.timeStamp;
        e.preventDefault(); e.stopImmediatePropagation();
        nav?.click();
      } else prev = el && { el, name: nameOf(el), x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    let turn = 0, tapped = 0;
    let own = false; // 自己用手划过了，不算跳
    const moved = () => { own = true; };
    const on = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('button, a, summary');
      if (!el || el.hasAttribute('download')) return; // 下载文件时程序自己点的那个链接挂在页尾，不是人点的：照它滚就滑到最底（38i-2）
      tapped = Date.now();
      const byKey = !e.detail || document.activeElement === el;
      if (el.textContent === '重试') { // 又没连上的，字和按钮都不变，像没点着（盲审五 w46m-2）
        el.dataset.retry = '';
        setTimeout(() => { delete el.dataset.retry; if (el.isConnected && el.textContent === '重试') setGone({ say: '还没连上，过一会儿再试' }); }, 1500);
      }
      if (el.matches('.app-tabbar a, .app-tabs a')) { if (el.getAttribute('href') === (location.hash || '#/today')) window.scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' }); return; }
      const label = el.getAttribute('aria-label') || (el.textContent === '取消定日' ? '取消定日' : ''), told = el.dataset.off /* 按钮自己写好撤回时说哪句 */, off = !!told || /^([去删]掉|取消定日|还清|以后每月都不记)/.test(label) && !el.closest('.today-often'); // 「取消定日」和「去掉」一样：点了就没，要能撤回
      if (byKey && el.matches('button')) keepSpot(el, off);
      const was = mine(), y = scrollY, at = page();
      own = false;
      setTimeout(() => {
        if (typeof localStorage === 'undefined') return; // 页面已经拆了（只在测试里碰到）
        const now = mine(), keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => was[k] !== now[k]);
        if (!keys.length) return;
        if (!off) { if (keys.some((k) => kindOfKey(k) === 'mine') && !el.matches(SELECT)) haptic('ok'); return; }
        haptic('off');
        const stale = () => keys.some((k) => (localStorage.getItem(k) ?? undefined) !== now[k]);
        setGone({ say: told ?? (label.startsWith('以后') ? label : `已${label}`), stale, undo: () => {
          // 整份写回：这几秒里又改过的，写回去会把后来改的也盖掉，不撤
          if (stale()) return false;
          for (const k of keys) if (was[k] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, was[k]);
          for (const x of EVTS) window.dispatchEvent(new Event(x));
          return true;
        } });
      }, 30);
      const me = ++turn; // 又点了别的，上一下就不再看
      if (el.closest('.feel-box, .dj-tool .dj-run, .pro-page')) return; // 点「回到刚才」滑回去，不再冒一颗反方向的；日课单有自己的三步条，这一颗只会压在日期和「删除这份委托」旁边；推算出了结果，填的就收在上面一行，不用回
      const h = document.documentElement.scrollHeight, top = el.getBoundingClientRect().top, near = el.parentElement!, swap = !!el.closest('.dj-result, [data-asking]'), nearTop = near.getBoundingClientRect().top;
      // 宜忌的「展开全部」一直停在原处；选日子页上的按钮点了停在原处（e2e/pick-stay.cjs），只有贴着底栏、点开一点都看不见的才滚
      if (top > innerHeight * (el.matches('.leaf-more') ? 1 : at.startsWith('#/pick') ? 0.75 : 0.5)) for (const ms of [120, 500]) setTimeout(() => { // 500：按需取的那几块后到
        if (own || page() !== at || Math.abs(scrollY - y) > 4 || document.documentElement.scrollHeight - h < 80) return;
        if (swap && !near.isConnected) return; // 问的那块整个换成了答案，答案自己停好了（useReveal）：再滚就把标题推到顶栏后面
        if (near.isConnected && near.getBoundingClientRect().top - nearTop > 60) return; // 新的那块出在它上面（首句旁「剪完了」，回话在页首）：往下滚反而把回话滚没了（r21h-7）
        if (el.isConnected && el.getAttribute('aria-expanded') !== 'true' && !(el.matches('summary') && (el.parentElement as HTMLDetailsElement).open)) return;
        window.scrollBy({ top: top - innerHeight * 0.35, behavior: calm() ? 'instant' : 'smooth' });
      }, ms);
      let n = -12; // 慢网上资料回来才跳，一共看 2.4 秒
      const look = () => {
        if (own || off || me !== turn || !el.isConnected /* 点的那块没了（去掉、换一天），回到刚才那儿是空的 */ || page() !== at) return;
        if (Math.abs(scrollY - y) > innerHeight * 0.9) setBack({ y, at }); else if (n++ < 8) setTimeout(look, 120);
      };
      setTimeout(look, 120);
    };
    const full = ({ detail: k }: CustomEventInit<string>) => {
      if (Date.now() - tapped > 1500 || (kindOfKey(k!) !== 'mine' && k !== 'huangli.kept.v1')) return;
      haptic('bad');
      setTimeout(() => { if (!/没能存下来/.test(document.body.textContent!.replace(/[\u200b\u2060]/g, ''))) setGone({ say: NO_SAVE }); }, 60); // 那一处自己说了的不再说
    };
    window.addEventListener('huangli:full', full as EventListener);
    document.addEventListener('click', twice, true); // 要在 on 前面
    document.addEventListener('click', on, true);
    for (const x of ['touchmove', 'wheel']) window.addEventListener(x, moved, { passive: true });
    return () => { own = true; /* 页面收走了，还在等的那几下也停 */ window.removeEventListener('huangli:full', full as EventListener); document.removeEventListener('click', twice, true); document.removeEventListener('click', on, true); for (const x of ['touchmove', 'wheel']) window.removeEventListener(x, moved); };
  }, []);

  // 填完一格接着点按钮：格子一失焦，页面多出一行字、按钮挪了位置，这一下就落在空白处。手指没动的，算按下时的那个
  useEffect(() => {
    let p: { el: HTMLElement; x: number; y: number } | null = null;
    const down = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('button, a, summary, label');
      p = el && document.activeElement?.matches('input, textarea, select') ? { el, x: e.clientX, y: e.clientY } : null;
    };
    const hit = (e: MouseEvent) => {
      const q = p;
      p = null;
      if (!q?.el.isConnected || q.el.contains(e.target as Node) || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 12) return;
      e.preventDefault(); e.stopPropagation();
      q.el.click();
    };
    // 单行格子的回车键写「完成」（搜索的写「搜索」），按下去键盘收起，底下的结果露出来；拼音还没选好字的回车不算。iPhone 在 focusin 之前就把键盘样子定了，所以手指一碰就写上
    const line = (t: EventTarget | null) => (t instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file|range)$/.test(t.type) ? t : null);
    const focus = (e: Event) => { const t = e.target as Element, i = line(t.closest?.('label')?.control ?? t); if (i && !i.enterKeyHint && !/^(date|time|month)$/.test(i.type) /* 点了出日历、滚轮，没有回车键 */) i.enterKeyHint = i.type === 'search' ? 'search' : 'done'; };
    const enter = (e: KeyboardEvent) => { const i = line(e.target); if (i && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) setTimeout(() => i.blur()); }; // 等表单照常提交完
    // iOS 26 收了键盘，看得见的那一窗有时没跟着回来（offsetTop 还大于 0），顶栏、底栏就错开一截：挪一像素再挪回，逼它重算。平常 offsetTop 是 0，什么也不做
    const shut = () => { setTimeout(() => { const v = window.visualViewport, d = scrollY ? -1 : 1; if (v && v.scale === 1 && v.offsetTop > 0 && !typing()) { window.scrollBy(0, d); window.scrollBy(0, -d); } }, 350); };
    const all = [['mousedown', down], ['click', hit], ['touchstart', focus], ['focusin', focus], ['focusout', shut], ['keydown', enter]] as [string, (e: Event) => void][];
    for (const [t, f] of all) document.addEventListener(t, f, true);
    return () => { for (const [t, f] of all) document.removeEventListener(t, f, true); };
  }, []);

  // 5. 存完换到别的页的（「我的」来填生日，存完回去）：在那一页说一声（N19g-4）
  useEffect(() => { const on = (e: Event) => setGone({ say: String((e as CustomEvent).detail) }); window.addEventListener('huangli:said', on); return () => window.removeEventListener('huangli:said', on); }, []);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.feel-box');
    if (!el || (!gone && !back)) return;
    let seen = 0, slid = Date.now(); // 看得见多久了；上一次滑动
    const off = () => (gone ? setGone(null) : setBack(null));
    const slide = () => { slid = Date.now(); el.classList.remove('is-on'); if (!gone && Math.abs(scrollY - back!.y) < innerHeight * 0.5) off(); /* 自己滑回去了 */ };
    const t = setInterval(() => {
      if (gone?.stale?.()) return off();
      if (!gone && page() !== back!.at) return off(); // 慢机器上换页那一下可能早过了这里开始听，记着是哪一页点的再比
      const on = Date.now() - slid > 250 && place(el, !!gone);
      el.classList.toggle('is-on', on);
      if (on && !el.contains(document.activeElement) && (seen += 100) >= (gone && (gone.undo || gone.say.length > 8) ? 7000 : 3000)) off(); // 「存好了」三个字，不多盖着底下的提醒（盲审六 x43f-L2）
    }, 100);
    const away = (e: Event) => { if (!gone && !el.contains(e.target as Node)) off(); };
    window.addEventListener('scroll', slide, { passive: true }); document.addEventListener('click', away);
    return () => { clearInterval(t); window.removeEventListener('scroll', slide); document.removeEventListener('click', away); el.classList.remove('is-on'); };
  }, [gone, back]);

  return (
    <div className="feel-box no-print">
      <p role="status">{gone && <span className="feel-pill">{tidyUser(gone.say)}{gone.undo && <button type="button" onClick={() => setGone(gone.undo!() ? null : { say: '后来又改过，撤不回来了' })}>撤回</button>}</span>}</p>
      {back !== null && !gone && <button type="button" className="feel-pill" onClick={() => { window.scrollTo({ top: back.y, behavior: calm() ? 'instant' : 'smooth' }); setBack(null); }}>{back.y < scrollY ? '↑' : '↓'} 回到刚才</button>}
    </div>
  );
}
