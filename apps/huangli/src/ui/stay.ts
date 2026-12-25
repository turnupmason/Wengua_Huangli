import { type RefObject, useEffect } from 'react';

/**
 * 往下滑过以后，上面的块晚到、变高：屏上正看着的那一行留在原处。Safari 旧版没有滚动锚定，Chromium 的碰上占位换样式就不管用，所以一律由这里来。
 * 高度一变，画出来之前就把差的补上。盯屏幕中间那行，换掉了就往上找、再往下找；点了哪颗，盯那颗。手指按着、正在滑的时候不动，不和人抢。
 */
export function useStay(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rows: [Element, number][] = [], at = 0, touch = false, busy = false, timer = 0, own: Element | null = null;
    const mark = (keep?: [Element, number]) => { // keep：接着盯同一行、同一个高低，零头不越攒越多
      busy = false; rows = keep ? [keep] : []; at = scrollY;
      const put = (e: Element | null, y: number) => { const top = e?.getBoundingClientRect().top ?? 0; if (e && e !== el && el.contains(e) && top > y - 60 && rows.every(([x]) => x !== e)) rows.push([e, top]); };
      if (own?.isConnected) put(own, 0);
      const mid = innerHeight / 2;
      for (let y = mid; y > 0; y -= 14) put(document.elementFromPoint(innerWidth / 2, y), y);
      for (let y = mid; y < innerHeight; y += 14) put(document.elementFromPoint(innerWidth / 2, y), y);
    };
    const soon = (ms = 120) => { busy = ms === 120; clearTimeout(timer); timer = window.setTimeout(() => mark(), ms); };
    const scrolled = () => { if (Math.abs(scrollY - at) > 1) { own = null; soon(); } };
    const down = () => { touch = true; }, up = () => { touch = false; soon(); };
    const tap = (e: Event) => { own = (e.target as Element).closest?.('button, a, summary') ?? null; if (own) { clearTimeout(timer); mark(); } };
    const ro = new ResizeObserver(() => {
      const row = rows.find(([e]) => e.isConnected);
      if (!busy && !touch && at > 0 && Math.abs(scrollY - at) <= 1 && row) {
        const d = row[0].getBoundingClientRect().top - row[1];
        if (Math.abs(d) >= 1) window.scrollBy({ top: d, behavior: 'instant' });
      }
      if (!busy) mark(scrollY > 0 ? row : undefined);
    });
    // 占位换成一样高的字：高度没变，上面那个不响，盯的那行却没了，过一会儿重新挑一行
    const mo = new MutationObserver(() => { if (!busy && rows[0] && !rows[0][0].isConnected) soon(50); });
    const css = document.body.style, on = { passive: true, capture: true };
    css.setProperty('overflow-anchor', 'none');
    ro.observe(el); mo.observe(el, { childList: true, subtree: true });
    addEventListener('scroll', scrolled, on); addEventListener('touchstart', down, on); addEventListener('touchend', up, on); addEventListener('touchcancel', up, on); addEventListener('click', tap, on);
    return () => {
      ro.disconnect(); mo.disconnect(); clearTimeout(timer); css.removeProperty('overflow-anchor');
      removeEventListener('scroll', scrolled, on); removeEventListener('touchstart', down, on); removeEventListener('touchend', up, on); removeEventListener('touchcancel', up, on); removeEventListener('click', tap, on);
    };
  }, [root]);
}
