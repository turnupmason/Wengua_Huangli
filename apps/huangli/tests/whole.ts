/** 按整句找元素：tidy() 把段尾几个字包进 span 防单字落行，getByText 默认只看元素自己的文字，找不到；这里按 textContent 找最里层那个。 */
export const whole = (m: string | RegExp) => (_: string, el: Element | null) => {
  const hit = (e: Element) => (typeof m === 'string' ? (e.textContent ?? '').trim() === m : m.test(e.textContent ?? ''));
  return !!el && hit(el) && ![...el.children].some(hit);
};
