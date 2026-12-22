/**
 * 「典籍」频道取内容（server/knowledge.ts）。书目免费；全文、检索要会员（401／403 → AlmanacLocked）；工具数据表与解梦索引免费试用开放（D-0021 第 26 点）。
 * 同一请求只取一次；失败的不记。会员资格变了由调用方换 key 重取。
 */
import type { DianjiFile, DianjiIndex, DianjiSearch } from '../domain/dianji';
import type { DreamSymbol } from '../domain/dream';
import { AlmanacLocked, apiBase, boundedRead, currentToken } from './api';

const cache = new Map<string, Promise<unknown>>();
/** 一直不回的一分钟后算没取到（才有得重试）。 */
async function get<T>(path: string): Promise<T> {
  const auth = await currentToken();
  return boundedRead(60000, async (signal) => {
    const res = await fetch(`${apiBase()}${path}`, auth ? { signal, headers: { Authorization: `Bearer ${auth}` } } : { signal });
    if (res.status === 401) throw new AlmanacLocked('sign-in');
    if (res.status === 403) throw new AlmanacLocked('member');
    if (!res.ok) throw new Error(`knowledge ${res.status}`);
    return (await res.json()) as T;
  });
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
/** 《梦林玄解》拆小的一份（idx、soft、more、e0…、z0…，见 server/menglinPack.ts）。 */
export const fetchMenglin = <T>(n: string) => once(`ml:${n}`, () => get<T>(`/api/knowledge/menglin?n=${n}`));
/** 检索一页：o 从第几处起，b 只看某本书，f 只看某门类。 */
export function searchDianji(q: string, opt: { o?: number; b?: string; f?: string } = {}) {
  const qs = new URLSearchParams({ q });
  if (opt.o) qs.set('o', String(opt.o));
  if (opt.b) qs.set('b', opt.b);
  if (opt.f) qs.set('f', opt.f);
  return once(`q:${qs}`, () => get<DianjiSearch>(`/api/knowledge/search?${qs}`));
}
/** 会员资格变了：清掉会员内容。 */
export const forgetDianji = () => {
  for (const k of [...cache.keys()]) if (k !== 'index') cache.delete(k);
};
