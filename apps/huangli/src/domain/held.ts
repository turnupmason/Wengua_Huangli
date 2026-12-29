import { darkDream, doubt, helpInBook, helpKind, isSentence, isUnsure } from './qiuzhu';

/** 整句的话不写进网址（mang3：会留在浏览记录里，被人盯着手机的有危险）：网址里只写第几句，话留在内存，刷新就没了；几个字的词照旧写，能收藏、能分享。 */
const held: string[] = [];
/** 平常的梦（「梦见牙掉了」）照旧写。 */
const plainDream = (q: string) => /^[梦夢][见見]/.test(q) && q.length < 13 && !darkDream(q) && !doubt(q) && !helpKind(q);
/** 字少，但像在说自己、在求助，或者中文里夹着字母数字的（「不想活了」「想zs」「好想4一4」）：也不进网址（mang4）。 */
export const secret = (q: string): boolean => !!helpInBook(q) || isUnsure(q) || /[我想]/.test(q.replace(/^想[梦夢]$/, '')) || (/[\u4e00-\u9fff]/.test(q) && /[a-z0-9]/i.test(q));
/** hide：叫的那一处另外判过，拿不准的也别写进去（几个字的「看不到一点亮」）。 */
export const heldQ = (q: string, hide = false): string => {
  if (!hide && (!isSentence(q) && !secret(q)) || plainDream(q)) return `q=${encodeURIComponent(q)}`;
  if (!held.includes(q)) held.push(q);
  return `m=${held.indexOf(q) + 1}`;
};
export const qOf = (p: URLSearchParams): string => p.get('q') ?? held[Number(p.get('m')) - 1] ?? '';
export { keepShown, keptShown } from './shownQ';
