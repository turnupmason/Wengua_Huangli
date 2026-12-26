import { darkDream, doubt, helpKind, isSentence } from './qiuzhu';

/** 整句的话不写进网址（mang3：会留在浏览记录里，被人盯着手机的有危险）：网址里只写第几句，话留在内存，刷新就没了；几个字的词照旧写，能收藏、能分享。 */
const held: string[] = [];
/** 平常的梦（「梦见牙掉了」）照旧写。 */
const plainDream = (q: string) => /^[梦夢][见見]/.test(q) && q.length < 13 && !darkDream(q) && !doubt(q) && !helpKind(q);
export const heldQ = (q: string): string => {
  if (!isSentence(q) || plainDream(q)) return `q=${encodeURIComponent(q)}`;
  if (!held.includes(q)) held.push(q);
  return `m=${held.indexOf(q) + 1}`;
};
export const qOf = (p: URLSearchParams): string => p.get('q') ?? held[Number(p.get('m')) - 1] ?? '';
