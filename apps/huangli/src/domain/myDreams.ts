/** 「我的梦」：解过的梦记在这台设备上，能回来再看，不扣次数、不上传（第十一轮 r21-7、p21-N9）。最多 50 条。 */
import { helpInDream } from './qiuzhu';

export type MyDream = { q: string; date: string; head: string };
const KEY = 'huangli.dreams';
export function readDreams(): MyDream[] {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => x && typeof x.q === 'string' && typeof x.date === 'string' && typeof x.head === 'string' && helpInDream(x.q) !== 'life') : [];
  } catch {
    return [];
  }
}
export function writeDreams(l: MyDream[]) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* 存不下就只在本页显示 */ }
  return l;
}
/** 新的在前；同一个梦再解一次，换成新的结论。 */
export const addDream = (l: MyDream[], x: MyDream) => [x, ...l.filter((y) => y.q !== x.q || y.date !== x.date)].slice(0, 50);
