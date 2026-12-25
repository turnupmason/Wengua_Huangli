import { type RefObject, useEffect } from 'react';

type Row = [Element, number];
/**
 * 往下滑过以后，上面的块晚到、变高：屏上正看着的那一行留在原处。Safari 旧版没有滚动锚定，Chromium 的会挑到屏外那行去，所以一律由这里来。
 * 内容一变，画出来之前就把差的补上。盯屏幕中间那行，换掉了就往上找、再往下找；点了哪颗，盯那颗。手指按着、正在滑的时候不动，不和人抢。
 */
export function useStay(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rows: Row[] = [], at = 0, touch = false, busy = false, timer = 0, frame = 0, own: Element | null = null;
    const mark = (keep?: Row) => { // keep：接着盯同一行、同一个高低，零头不越攒越多
      busy = false; rows = keep ? [keep] : []; at = scrollY;
      if (!at) return; // 停在页首的不管：新到的块就在眼前
      const put = (e: Element | null, y: number) => { const top = e?.getBoundingClientRect().top ?? 0; if (e && e !== el && el.contains(e) && top > y - 60 && rows.every(([x]) => x !== e)) rows.push([e, top]); };
      if (own?.isConnected) put(own, 0);
      const mid = innerHeight / 2;
      for (let y = mid; y > 0; y -= 14) put(document.elementFromPoint(innerWidth / 2, y), y);
      for (let y = mid; y < innerHeight; y += 14) put(document.elementFromPoint(innerWidth / 2, y), y);
    };
    const fix = () => {
      if (busy) return;
      const still = Math.abs(scrollY - at) <= 1, row = rows.find(([e]) => e.isConnected), d = row ? row[0].getBoundingClientRect().top - row[1] : 0;
      if (!touch && still && Math.abs(d) >= 1) window.scrollBy({ top: d, behavior: 'instant' });
      mark(still && row === rows[0] ? row : undefined);
    };
    const soon = () => { busy = true; clearTimeout(timer); timer = window.setTimeout(() => mark(), 120); };
    const scrolled = () => { if (Math.abs(scrollY - at) > 1) { own = null; soon(); } };
    const down = () => { touch = true; }, up = () => { touch = false; soon(); };
    const tap = (e: Event) => { own = (e.target as Element).closest?.('button, a, summary') ?? null; if (own) { clearTimeout(timer); mark(); } };
    // 整页高度没变、里头挪了位的，靠 mo；图片、字体这类不动节点的，靠 ro
    const ro = new ResizeObserver(fix), mo = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fix); });
    const css = document.body.style, on = { passive: true, capture: true };
    css.setProperty('overflow-anchor', 'none');
    ro.observe(el); mo.observe(el, { childList: true, subtree: true, characterData: true });
    addEventListener('scroll', scrolled, on); addEventListener('touchstart', down, on); addEventListener('touchend', up, on); addEventListener('touchcancel', up, on); addEventListener('click', tap, on);
    return () => {
      ro.disconnect(); mo.disconnect(); clearTimeout(timer); cancelAnimationFrame(frame); css.removeProperty('overflow-anchor');
      removeEventListener('scroll', scrolled, on); removeEventListener('touchstart', down, on); removeEventListener('touchend', up, on); removeEventListener('touchcancel', up, on); removeEventListener('click', tap, on);
    };
  }, [root]);
}
