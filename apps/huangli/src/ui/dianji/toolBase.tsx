/** 推算各项共用的：日期范围、日期写法、取古书的表、切「哪一套」。 */
import type { BookTables } from '../../domain/bookDay';
import { fetchDianjiData } from '../../services/knowledge';
import { useJiaStore } from '../../services/jia';
import { lazyRetry } from '../shell';

/** 1901–2099 年之间（lunar-javascript 与各表都只到这个范围）。 */
export const inRange = (d: string) => d >= '1901-01-01' && d <= '2099-12-31';
export const cnDate = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** 取过的表。 */
const tableCache = new Map<string, Promise<BookTables>>();
/** 取几张表，按文件名作键（与 bookDay／bookYear 约定一致）。 */
export function loadBookTables(paths: string[]): Promise<BookTables> {
  const key = paths.join(',');
  let p = tableCache.get(key);
  if (!p) {
    p = Promise.all(paths.map((x) => fetchDianjiData(x))).then((fs) => Object.fromEntries(fs.map((f) => [f.path.split('/').pop()!, JSON.parse(f.text)])));
    p.catch(() => tableCache.delete(key));
    tableCache.set(key, p);
  }
  return p;
}

export const qmTables = () => Promise.all([import('../../domain/qiming'), loadBookTables(['sources/data/qiming-app.json'])]).then(([m, r]) => m.unpackQiming(r['qiming-app.json']) as BookTables);

const SetPickBar = lazyRetry(() => import('./SetPickBar').then((m) => m.SetPickBar), undefined, <></>);
/** 存了几套「我家」时，在工具里也能切；只有一套的不出。 */
export function SetPick() {
  const [store] = useJiaStore();
  return store.sets.length < 2 ? null : <SetPickBar />;
}
SetPick.preload = SetPickBar.preload;

/** 出结果时才用得上的一大串说法（plain、decisive、rank……）：表单先出来，这些随后下；点「测算」时没到就等它（now 还没有时先 get）。 */
const LATES: (() => Promise<unknown>)[] = [];
export function late<T>(load: () => Promise<T>) {
  const x = { now: undefined as T | undefined, get: () => (x.now ? Promise.resolve(x.now) : load().then((m) => (x.now = m))) };
  LATES.push(x.get);
  return x;
}
export const readyLate = () => Promise.all(LATES.map((f) => f()));
