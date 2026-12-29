export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

/** 收起一段很长的内容后，标题若已翻到屏幕上方（或被吸顶的顶栏盖住），翻回来（2026-12-14 交互自查）。标题须有 scroll-margin-top。 */
export function backIntoView(el: Element | null | undefined) {
  if (el && el.getBoundingClientRect().top < (parseFloat(getComputedStyle(el).scrollMarginTop) || 90)) el.scrollIntoView?.({ behavior: scrollBehavior(), block: 'start' });
}

/** 光标放进一格日期、下拉。手机上不放：App 里一聚焦就弹出日历、菜单，盖住这张表和「公历／农历」（同 ProView、toolKit）。 */
export const focusBox = (el: HTMLElement | null | undefined) => { if (!window.matchMedia?.('(pointer: coarse)').matches) el?.focus({ preventScroll: true }); };

/** 「去填」：停在头一格空的生日上，光标也放进去；都填了的停在「你现在是」。表单是点开才取的，头一下点到的折叠栏会整个换掉，等真表单出来再滚（N04f-1、N25g-2：以为按钮坏了）。 */
export function toBlank(find: () => Element | null | undefined) {
  let n = 0;
  const go = () => {
    const box = find();
    if (!box?.querySelector('.alm-jia-body') && n++ < 50) return void setTimeout(go, 100);
    const at = box?.querySelector<HTMLInputElement>('.alm-jia-birth .zh-in.is-empty input');
    (at?.closest('.alm-jia-birth') ?? box?.querySelector('[aria-label="身份"]') ?? box)?.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' });
    focusBox(at);
  };
  setTimeout(go, 60);
}
