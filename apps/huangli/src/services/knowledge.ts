/**
 * 「典籍」频道取内容（server/knowledge.ts）。书目免费；全文、检索、数据表要会员（401／403 → AlmanacLocked）。
 * 同一请求只取一次；失败的不记。会员资格变了由调用方换 key 重取。
 */
import type { DianjiFile, DianjiIndex, DianjiSearch } from '../domain/dianji';
import type { DreamSymbol } from '../domain/dream';
import { AlmanacLocked, apiBase, currentToken } from './api';

const cache = new Map<string, Promise<unknown>>();
async function get<T>(path: string): Promise<T> {
  const auth = await currentToken();
  const res = await fetch(`${apiBase()}${path}`, auth ? { headers: { Authorization: `Bearer ${auth}` } } : undefined);
  if (res.status === 401) throw new AlmanacLocked('sign-in');
  if (res.status === 403) throw new AlmanacLocked('member');
  if (!res.ok) throw new Error(`knowledge ${res.status}`);
  return (await res.json()) as T;
}
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined;
  if (!p) {
    p = load();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
    if (cache.size > 60) cache.delete(cache.keys().next().value!);
  }
  return p;
}

export const fetchDianjiIndex = () => once('index', () => get<DianjiIndex>('/api/knowledge/index'));
export const fetchDianjiDoc = (p: string) => once(`doc:${p}`, () => get<DianjiFile>(`/api/knowledge/doc?p=${encodeURIComponent(p)}`));
export const fetchDianjiData = (p: string) => once(`data:${p}`, () => get<DianjiFile>(`/api/knowledge/data?p=${encodeURIComponent(p)}`));
export const fetchDreams = () => once('dream', () => get<{ symbols: DreamSymbol[] }>('/api/knowledge/dream').then((x) => x.symbols));
export const searchDianji = (q: string) => once(`q:${q}`, () => get<DianjiSearch>(`/api/knowledge/search?q=${encodeURIComponent(q)}`));
/** 会员资格变了：清掉会员内容。 */
export const forgetDianji = () => {
  for (const k of [...cache.keys()]) if (k !== 'index') cache.delete(k);
};
