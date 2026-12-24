/** 在这几个标点后面断开，标点留在前一段。不写成「(?<=」的正则：iOS 16.4 以前的 Safari 不认，带着它的那个文件整个打不开（App 支持到 iOS 15）。 */
export const cutAfter = (s: string, marks: string): string[] => {
  const out = [''];
  for (const c of s) { out[out.length - 1] += c; if (marks.includes(c)) out.push(''); }
  if (out.length > 1 && !out[out.length - 1]) out.pop();
  return out;
};
