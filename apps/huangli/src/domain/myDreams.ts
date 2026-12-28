/** 「我的梦」：解过的梦记在这台设备上，能回来再看，不扣次数、不上传（第十一轮 r21-7、p21-N9）。最多 50 条。 */
import { helpInDream } from './qiuzhu';

/** 解梦拿不准时问的「醒来是什么感觉」。 */
export type FeelId = 'ease' | 'glad' | 'fear' | 'sad' | 'mad' | 'none';
export const FEELS: [FeelId, string][] = [['ease', '松了口气'], ['glad', '高兴'], ['fear', '害怕'], ['sad', '难过'], ['mad', '生气或委屈'], ['none', '说不上来']];
export const feelName = (f?: string) => FEELS.find(([k]) => k === f)?.[1] ?? '';

/** feel：FEELS 里的一样；没问过的、老的没有。 */
export type MyDream = { q: string; date: string; head: string; feel?: string };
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
