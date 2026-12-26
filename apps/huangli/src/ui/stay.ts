import { type RefObject, useEffect } from 'react';

type Row = [Element, number];
let goal: (() => void) | null = null, goalEnd = 0;
/**
 * 进页就该停在某一块的（从日历、提醒、分享、首页点进来），都走这里：先停过去；它自己、它上面的字晚到，画出来之前照它再停一次，手一碰就放开。
 * go 里只管滚（要停的那块还没出来就什么都不做，等它出来）。原来各处自己滚一回，字晚一步，useStay 留住的是滑过头的那一行，问话压在顶栏后面（06i-1）。
 */
export function land(go: () => void) { goal = go; goalEnd = performance.now() + 10000; go(); }
const FREE = ['wheel', 'keydown', 'mousedown', 'hashchange'] as const;
/**
 * 往下滑过以后，上面的块晚到、变高：屏上正看着的那一行留在原处。Safari 旧版没有滚动锚定，Chromium 的会挑到屏外那行去，所以一律由这里来。
 * 内容一变，画出来之前就把差的补上。盯屏幕中间那行，换掉了就往上找、再往下找；点了哪颗、在哪格打字，盯那个。手指按着、正在滑的时候不动，不和人抢。
 */
export function useStay(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rows: Row[] = [], at = 0, slid = 0, touch = false, timer = 0, frame = 0, own: Element | null = null;
    const box = () => { const a = document.activeElement; return a?.matches('input:not([type=checkbox], [type=radio], [type=range], [type=file]), textarea') && el.contains(a) ? a : null; };
    const mark = (keep?: Row) => { // keep：接着盯同一行、同一个高低，零头不越攒越多
      rows = keep ? [keep] : []; at = scrollY;
      if (!at) return; // 停在页首的不管：新到的块就在眼前
      const put = (e: Element | null, y: number) => { const top = e?.getBoundingClientRect().top ?? 0; if (e && e !== el && el.contains(e) && top > y - 60 && rows.every(([x]) => x !== e)) rows.push([e, top]); };
      const hold = own?.isConnected ? own : box(); // 正在打字的盯住那一格：键盘把页面推上去一截后，搜出来的变长，别把格子推到顶栏后面
      if (hold) put(hold, 0);
      const by = hold ? hold.getBoundingClientRect().top : 0, mid = by > 0 && by < innerHeight ? by : innerHeight / 2; // 点了就没的（「出了」换成回话）：从它那儿往上找，盯住它上面那行，回话才不会滑到顶栏后面
      for (let y = mid; y > 0; y -= 14) put(document.elementFromPoint(innerWidth / 2, y), y);
      for (let y = mid; y < innerHeight; y += 14) put(document.elementFromPoint(innerWidth / 2, y), y);
    };
    const soon = () => { slid = performance.now(); clearTimeout(timer); timer = window.setTimeout(() => mark(), 120); };
    // 滑的时候只把记着的高低跟着减，不去量；记着的都滑出屏了才重记。手机忙、上面那个钟晚响，也不会没得照
    const scrolled = () => {
      const by = scrollY - at;
      if (Math.abs(by) <= 1) return;
      at = scrollY;
      if (by < 0 && at + innerHeight >= document.documentElement.scrollHeight - 1) return; // 页变短，浏览器自己往回收的，不是人在滑：记着的高低不变
      own = null; rows = rows.map(([e, top]): Row => [e, top - by]).filter(([e, top]) => e.isConnected && top > 0 && top < innerHeight);
      if (!rows.length) mark();
      soon();
    };
    const fix = () => {
      if (goal && performance.now() < goalEnd) { goal(); return mark(); }
      scrolled();
      const row = rows.find(([e]) => e.isConnected), d = row ? row[0].getBoundingClientRect().top - row[1] : 0, sliding = touch || performance.now() - slid < 80;
      if (!sliding && Math.abs(d) >= 1) window.scrollBy({ top: d, behavior: 'instant' });
      // 到页底滚不够的，就照现在的样子重新挑，不等页长了再拽回去
      mark(!sliding && row && row === rows[0] && Math.abs(row[0].getBoundingClientRect().top - row[1]) <= 1 ? row : undefined);
    };
    const free = () => { goal = null; };
    const down = () => { touch = true; free(); }, up = () => { touch = false; soon(); };
    const tap = (e: Event) => { free(); own = (e.target as Element).closest?.('button, a, summary, input, textarea') ?? null; if (own) { clearTimeout(timer); mark(); } };
    const shown = () => { if (!rows.length) mark(); }; // 刚开的卡先藏一会儿（feel.css 的 hold），藏着时点不中字，露出来补记
    // 整页高度没变、里头挪了位的，靠 mo；图片、字体这类不动节点的，靠 ro
    const ro = new ResizeObserver(fix), mo = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fix); });
    const css = document.body.style, on = { passive: true, capture: true };
    css.setProperty('overflow-anchor', 'none');
    ro.observe(el); mo.observe(el, { childList: true, subtree: true, characterData: true });
    addEventListener('animationend', shown, on); addEventListener('animationcancel', shown, on); addEventListener('scroll', scrolled, on); addEventListener('touchstart', down, on); addEventListener('touchend', up, on); addEventListener('touchcancel', up, on); addEventListener('click', tap, on); for (const x of FREE) addEventListener(x, free, on);
    return () => {
      ro.disconnect(); mo.disconnect(); clearTimeout(timer); cancelAnimationFrame(frame); css.removeProperty('overflow-anchor');
      removeEventListener('animationend', shown, on); removeEventListener('animationcancel', shown, on); removeEventListener('scroll', scrolled, on); removeEventListener('touchstart', down, on); removeEventListener('touchend', up, on); removeEventListener('touchcancel', up, on); removeEventListener('click', tap, on); for (const x of FREE) removeEventListener(x, free, on);
    };
  }, [root]);
}
