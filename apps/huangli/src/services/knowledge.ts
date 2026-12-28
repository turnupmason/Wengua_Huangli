/**
 * 「典籍」频道取内容（server/knowledge.ts）。书目免费；全文、检索要会员（401／403 → AlmanacLocked）；工具数据表与解梦索引免费试用开放（D-0021 第 26 点）。
 * 同一请求只取一次；失败的不记。会员资格变了由调用方换 key 重取。
 */
import { withoutBooks, type DianjiFile, type DianjiIndex, type DianjiSearch } from '../domain/dianji';
import { HIDDEN_BOOKS } from '../domain/flags';
import type { DreamSymbol } from '../domain/dream';
import { AlmanacLocked, apiBase, currentToken, jsonOf, fetchAgain } from './api';

const cache = new Map<string, Promise<unknown>>();
/** 等回音最多 25 秒：这么久连头都没回来就算没取到，页面给「重试」，不让人干等一分钟（f30-5）。推算、典籍取资料都走这里，上限只此一处。 */
export const KB_FIRST_MS = 25000;
/** 已经回了、正文还在往下传的（慢网、大表）再等这么久，不半路掐掉。 */
export const KB_BODY_MS = 35000;
async function get<T>(path: string): Promise<T> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // 取消信号负责停止传输，计时器负责让页面结束等待（正文读取不理会取消时也结束；同 api.ts 的 boundedRead）
  const within = (ms: number) => new Promise<never>((_, reject) => { clearTimeout(timer); timer = setTimeout(() => { reject(new Error('calendar timeout')); stop.abort(); }, ms); });
  try {
    const auth = await Promise.race([currentToken(), within(KB_FIRST_MS)]);
    const res = await Promise.race([fetchAgain(`${apiBase()}${path}`, auth ? { signal: stop.signal, headers: { Authorization: `Bearer ${auth}` } } : { signal: stop.signal }), within(KB_FIRST_MS)]);
    if (res.status === 401) throw new AlmanacLocked('sign-in');
    if (res.status === 403) throw new AlmanacLocked('member');
    if (!res.ok) throw new Error(`knowledge ${res.status}`);
    return await Promise.race([jsonOf<T>(res), within(KB_BODY_MS)]);
  } finally {
    clearTimeout(timer);
  }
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

export const fetchDianjiIndex = () => once('index', () => get<DianjiIndex>('/api/knowledge/index').then((x) => withoutBooks(x, HIDDEN_BOOKS)));
export const fetchDianjiDoc = (p: string) => once(`doc:${p}`, () => get<DianjiFile>(`/api/knowledge/doc?p=${encodeURIComponent(p)}`));
/** 要会员的篇目，开头几行。 */
export const fetchDianjiHead = (p: string) => once(`head:${p}`, () => get<DianjiFile>(`/api/knowledge/head?p=${encodeURIComponent(p)}`));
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
  if (HIDDEN_BOOKS.length) qs.set('no', HIDDEN_BOOKS.join());
  return once(`q:${qs}`, () => get<DianjiSearch>(`/api/knowledge/search?${qs}`));
}
/** 会员资格变了：清掉会员内容。 */
export const forgetDianji = () => {
  for (const k of [...cache.keys()]) if (k !== 'index') cache.delete(k);
};
