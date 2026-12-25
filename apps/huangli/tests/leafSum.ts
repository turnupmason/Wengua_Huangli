import { fireEvent } from '@testing-library/react';
/** 今日页总评（第十一轮 r01-9、r39-1）：首屏先说一句短的，整句收进「为什么」。点开，取整句——和选日子、分享比的是这一句。节日先说的那句不在内。 */
export function fullSum(r: { container: HTMLElement }): string {
  const p = r.container.querySelector('.leaf-sum');
  const b = p?.querySelector<HTMLElement>('button.dj-inline');
  if (b?.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
  return (b ? [...r.container.querySelectorAll('.leaf-sum > small')] /* 小问题、答案、理由分成几段（第三十三批第 14 组） */ : [p]).map((x) => x?.textContent ?? '').join('').trim();
}
