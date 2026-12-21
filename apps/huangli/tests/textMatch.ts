/** 按元素整段字找（标点挤压、断行把一句话拆成几个文字节点后，getByText 的正则只认单个文字节点）：取最里层整段字相符的元素。 */
export const byText = (re: RegExp) => (_: string, el: Element | null) =>
  !!el && re.test(el.textContent ?? '') && ![...el.children].some((c) => re.test(c.textContent ?? ''));
