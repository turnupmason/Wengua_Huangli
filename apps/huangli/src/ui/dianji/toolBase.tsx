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

/**
 * 出结果时才用得上的（算法、历法库、一大串说法）：表单先出来，这些随后下。
 * 每一样登记在这里；点「测算」、自动出结果时没到，由 toolKit 的 Form、useReplay 统一等，各工具里直接用 now。
 */
const LATES: { now?: unknown; get: () => Promise<unknown> }[] = [];
export function late<T>(load: () => Promise<T>) {
  const x = { now: undefined as T | undefined, get: (): Promise<T> => (x.now ? Promise.resolve(x.now) : load().then((m) => (x.now = m ?? (true as T)))) };
  LATES.push(x);
  return x;
}
export const readyLate = () => Promise.all(LATES.map((x) => x.get()));
/** 都到了给 null，没到给等的那个。 */
export const lateWait = () => (LATES.every((x) => x.now) ? null : readyLate());
/** 历法库按需下：打包以后是 CommonJS 转的，名字在里面取。 */
export const loadLunar = async () => { const { Solar, Lunar } = await import('lunar-javascript'); return { Solar, Lunar }; };
