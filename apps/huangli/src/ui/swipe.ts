import type { TouchEvent } from 'react';
import { haptic } from '../services/haptic';

let start: [number, number] | null = null;
let sheet: HTMLElement | null = null, moving = false;
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 松手没过线（或翻到头了）：弹回原处。 */
const settle = (el: HTMLElement | null) => {
  if (!el?.style.transform) return;
  const from = el.style.transform;
  el.style.transform = '';
  el.animate?.([{ transform: from }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
};

/**
 * 撕一页（2026-12-23）：旧的那页往翻的方向飞走，底下已经是新的一页。只是画面：不挡点按，连着翻也不等它；系统开了「减少动态效果」的不动。
 * flat：月历这种整块平移的，不歪。
 */
export function tear(page: HTMLElement | null, step: 1 | -1, flat = false): void {
  if (!page?.animate || calm()) return;
  const r = page.getBoundingClientRect(), from = page.style.transform || 'none';
  if (r.bottom < 0 || r.top > innerHeight) return;
  page.style.transform = '';
  document.querySelectorAll('.is-torn').forEach((x) => x.remove());
  const at = page.getBoundingClientRect(), old = page.cloneNode(true) as HTMLElement;
  old.classList.add('is-torn');
  old.inert = true;
  old.setAttribute('aria-hidden', 'true');
  Object.assign(old.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
  page.parentElement!.append(old);
  haptic('tear');
  old.animate([{ transform: from, opacity: 1 }, ...(flat ? [{ opacity: 0, offset: .35 }] : []) /* 月历的旧数字先收掉，不和新的叠在一起（盲审六 x46m-8） */, { transform: flat ? `translateX(${-step * 60}%)` : `translate(${-step * 112}%, -16px) rotate(${-step * 7}deg)`, opacity: flat ? 0 : .4 }], { duration: flat ? 200 : 300, easing: 'cubic-bezier(.4, 0, .8, .4)', fill: 'forwards' }).onfinish = () => old.remove();
}

/**
 * 第十一轮 r40-10：左右滑换月、换天（单手够不到顶上的箭头）。从屏幕边上起手的留给系统返回，能横着滚的格子里照常滚。
 * paper 给出跟着手指走的那张纸（2026-12-23）；没过线松手弹回去。
 */
export const swipe = (go: (step: 1 | -1, from: HTMLElement) => void, paper?: (from: HTMLElement) => HTMLElement | null) => ({
  onTouchStart: (e: TouchEvent) => {
    const t = e.touches[0];
    let wide = false;
    for (let el = e.target as HTMLElement | null; el && el !== e.currentTarget; el = el.parentElement) wide ||= el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX);
    start = e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !wide ? [t.clientX, t.clientY] : null;
    moving = false;
    sheet = start && !calm() ? paper?.(e.target as HTMLElement) ?? null : null;
  },
  onTouchMove: (e: TouchEvent) => {
    if (!start || !sheet) return;
    const dx = e.touches[0].clientX - start[0], dy = e.touches[0].clientY - start[1];
    if (!moving && Math.abs(dy) > 12) sheet = null; // 竖着走的是在翻页面
    else if (moving ||= Math.abs(dx) > 12 && Math.abs(dx) > 2 * Math.abs(dy)) sheet.style.transform = `translateX(${dx * 0.6}px)${sheet.matches('.leaf') ? ` rotate(${(dx * 0.008).toFixed(2)}deg)` : ''}`;
  },
  onTouchEnd: (e: TouchEvent) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1];
    start = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && !getSelection()?.toString()) go(dx < 0 ? 1 : -1, e.target as HTMLElement);
    settle(sheet);
  },
  onTouchCancel: () => { start = null; settle(sheet); },
});
