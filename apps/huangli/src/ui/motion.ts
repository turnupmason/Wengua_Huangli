export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

/** 收起一段很长的内容后，标题若已翻到屏幕上方（或被吸顶的顶栏盖住），翻回来（2026-12-14 交互自查）。标题须有 scroll-margin-top。 */
export function backIntoView(el: Element | null | undefined) {
  if (el && el.getBoundingClientRect().top < (parseFloat(getComputedStyle(el).scrollMarginTop) || 90)) el.scrollIntoView?.({ behavior: scrollBehavior(), block: 'start' });
}
