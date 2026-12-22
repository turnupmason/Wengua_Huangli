import type { TouchEvent } from 'react';

let start: [number, number] | null = null;
/** 第十一轮 r40-10：左右滑换月、换天（单手够不到顶上的箭头）。从屏幕边上起手的留给系统返回，能横着滚的格子里照常滚。 */
export const swipe = (go: (step: 1 | -1, from: HTMLElement) => void) => ({
  onTouchStart: (e: TouchEvent) => {
    const t = e.touches[0];
    let wide = false;
    for (let el = e.target as HTMLElement | null; el && el !== e.currentTarget; el = el.parentElement) wide ||= el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX);
    start = e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !wide ? [t.clientX, t.clientY] : null;
  },
  onTouchEnd: (e: TouchEvent) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1];
    start = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && !getSelection()?.toString()) go(dx < 0 ? 1 : -1, e.target as HTMLElement);
  },
});
