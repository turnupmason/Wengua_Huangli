let seg: Intl.Segmenter | null | undefined;
/** 限字数的称呼、名字：按看得见的字切，表情整个留或整个去，不从中间切出乱码（盲审五 w29m-2）。max 按存的长度算，和收的那头（.length）一把尺子。 */
export function cutText(s: string, max: number): string {
  if (s.length <= max) return s;
  seg ??= typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null;
  let out = '';
  for (const g of seg ? Array.from(seg.segment(s), (x) => x.segment) : s) { if (out.length + g.length > max) break; out += g; }
  return out;
}
