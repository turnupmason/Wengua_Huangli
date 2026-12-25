/**
 * 点了以后的回应，一处管全站（2026-12-23，创始人：使用感觉、反馈也是留人的要紧事）。首屏出完再下载。
 * 1. 「去掉」「删掉」点了就没：底栏上面冒一句，7 秒内能撤回。比对点之前、点之后的本机资料，不用每颗按钮各写一遍。
 * 2. 点一下跳出去一屏多的：给「回到刚才」。
 * 3. 已经在这一页，再点底栏那一格：回到最上面（和系统自带的 App 一样）。
 * 4. App 里：存下了震一下，没成震另一种（services/haptic.ts）。
 * 5. 点了没存下（存满了、浏览器不让存），那一处自己没说的，这里说一声（services/storage.ts）。
 */
import { useEffect, useState } from 'react';
import { haptic } from '../services/haptic';
import { kindOfKey } from '../services/keep';
import { NO_SAVE } from '../services/platform';
import { tidyUser } from './tidy';
import './feel-more.css';

type Store = Record<string, string>;
const mine = (): Store => Object.fromEntries(Object.keys(localStorage).filter((k) => ['mine', 'near'].includes(kindOfKey(k) ?? '')).map((k) => [k, localStorage.getItem(k)!]));
/** 撤回以后，开着的页面自己重读。 */
const EVTS = ['picked', 'after', 'follow', 'family', 'gifts', 'shun', 'ta', 'drive', 'remind', 'jia'].map((x) => `huangli:${x}`).concat('storage');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SELECT = '[aria-pressed], [aria-selected], [role=radio], [role=switch]';
/** 同一路径里也有换页的：选日子换一件事、打开一份单子、打印预览。 */
const page = () => { const [p, q] = location.hash.split('?'), s = new URLSearchParams(q); return [p, s.get('e'), s.get('c'), s.get('print')].join(); };

export function Feel() {
  const [gone, setGone] = useState<{ say: string; /** 撤不回来（后来又改过）给 false */ undo?: () => boolean } | null>(null);
  const [back, setBack] = useState<{ y: number; at: string } | null>(null);

  useEffect(() => {
    // 手快连点两下：头一下把那行去掉了、换了一页，第二下落在补上来的别的东西上（「去掉」会多删一行）。同一处紧跟着的、底下已经换了的，不算
    let prev: { el: Element; name: string; x: number; y: number; t: number } | null = null;
    const nameOf = (x: Element) => x.getAttribute('aria-label') || x.textContent!;
    const twice = (e: MouseEvent) => {
      const at = e.target as Element, el = at.closest?.('button, a, summary') ?? null;
      if (!e.detail || at.closest?.('label, input, select, textarea')) return; // 键盘按的；点字带出来的那一下
      if (prev && e.timeStamp - prev.t < 350 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 12 && el !== prev.el && (!el || nameOf(el) !== prev.name)) {
        prev.t = e.timeStamp;
        e.preventDefault(); e.stopImmediatePropagation();
      } else prev = el && { el, name: nameOf(el), x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    let own = false, tapped = 0; // 自己用手划过了，不算跳
    const moved = () => { own = true; };
    const on = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('button, a, summary');
      if (!el) return;
      tapped = Date.now();
      if (el.matches('.app-tabbar a, .app-tabs a')) { if (el.getAttribute('href') === (location.hash || '#/today')) window.scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' }); return; }
      const label = el.getAttribute('aria-label') || (el.textContent === '取消定日' ? '取消定日' : ''), off = /^([去删]掉|取消定日)/.test(label) && !el.closest('.today-often'); // 「取消定日」和「去掉」一样：点了就没，要能撤回
      const was = mine(), y = scrollY, at = page();
      own = false;
      setTimeout(() => {
        const now = mine(), keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => was[k] !== now[k]);
        if (!keys.length) return;
        if (!off) { if (keys.some((k) => kindOfKey(k) === 'mine') && !el.matches(SELECT)) haptic('ok'); return; }
        haptic('off');
        setGone({ say: `已${label}`, undo: () => {
          // 整份写回：这几秒里又改过的，写回去会把后来改的也盖掉，不撤
          if (keys.some((k) => (localStorage.getItem(k) ?? undefined) !== now[k])) return false;
          for (const k of keys) if (was[k] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, was[k]);
          for (const x of EVTS) window.dispatchEvent(new Event(x));
          return true;
        } });
      }, 30);
      let n = 0;
      const look = () => {
        if (own || page() !== at) return;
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
    // 单行格子的回车键写「完成」（搜索的写「搜索」），按下去键盘收起，底下的结果露出来；拼音还没选好字的回车不算
    const line = (t: EventTarget | null) => (t instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|file|range)$/.test(t.type) ? t : null);
    const focus = (e: FocusEvent) => { const i = line(e.target); if (i && !i.enterKeyHint) i.enterKeyHint = i.type === 'search' ? 'search' : 'done'; };
    const enter = (e: KeyboardEvent) => { const i = line(e.target); if (i && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) setTimeout(() => i.blur()); }; // 等表单照常提交完
    const all = [['mousedown', down], ['click', hit], ['focusin', focus], ['keydown', enter]] as [string, (e: Event) => void][];
    for (const [t, f] of all) document.addEventListener(t, f, true);
    return () => { for (const [t, f] of all) document.removeEventListener(t, f, true); };
  }, []);

  // 5. 存完换到别的页的（「我的」来填生日，存完回去）：在那一页说一声（N19g-4）
  useEffect(() => { const on = (e: Event) => setGone({ say: String((e as CustomEvent).detail) }); window.addEventListener('huangli:said', on); return () => window.removeEventListener('huangli:said', on); }, []);
  useEffect(() => { if (!gone) return; const t = setTimeout(() => setGone(null), 7000); return () => clearTimeout(t); }, [gone]);
  useEffect(() => {
    if (back === null) return;
    const off = () => setBack(null), near = () => { if (Math.abs(scrollY - back.y) < innerHeight * 0.5) off(); };
    const t = setTimeout(off, 12000), t2 = setTimeout(() => window.addEventListener('scroll', near, { passive: true }), 900); // 还在滑的时候不算
    const t3 = setInterval(() => { if (page() !== back.at) off(); }, 200); // 慢机器上换页那一下可能早过了这里开始听，记着是哪一页点的再比
    window.addEventListener('hashchange', off);
    return () => { clearTimeout(t); clearTimeout(t2); clearInterval(t3); window.removeEventListener('scroll', near); window.removeEventListener('hashchange', off); };
  }, [back]);

  return (
    <div className="feel-box no-print">
      <p role="status">{gone && <span className="feel-pill">{tidyUser(gone.say)}{gone.undo && <button type="button" onClick={() => setGone(gone.undo!() ? null : { say: '后来又改过，撤不回来了' })}>撤回</button>}</span>}</p>
      {back !== null && !gone && <button type="button" className="feel-pill" onClick={() => { window.scrollTo({ top: back.y, behavior: calm() ? 'instant' : 'smooth' }); setBack(null); }}>{back.y < scrollY ? '↑' : '↓'} 回到刚才</button>}
    </div>
  );
}
