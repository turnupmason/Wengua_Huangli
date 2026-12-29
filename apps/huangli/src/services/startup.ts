// 启动页等到目标日期的日签和时辰或目标月历到齐再取后台资源。直接进其他栏目、切页或请求失败时不一直等。
let resolve: (() => void) | undefined;
let pending: Promise<void> | undefined;

export function firstViewReady() {
  resolve?.();
}

/** 今日、选日子以外的页：那一页自己的分包都到齐、画出来了才算首屏出完（原来马上就放后台的东西，和正要看的抢网速，2026-12-25 慢网）。 */
const byChunk = () => typeof location !== 'undefined' && !!location.hash && !/^#\/(?:today|pick)(?:\?|$)/.test(location.hash);
let loading = 0;
export const pageDrawn = () => { if (!loading && byChunk()) firstViewReady(); };
/** 按需加载的页面和块都在这里记一笔（shell.tsx lazyRetry）；一块画出来还会要下一块，稍等一下再认。 */
export function chunkLoading(p: Promise<unknown>) {
  loading++;
  const end = () => { loading--; if (typeof window !== 'undefined') window.setTimeout(pageDrawn, 60); /* 页面拆了以后才到的（测试里）不管 */ };
  p.then(end, end);
}

export function afterFirstView(task: () => void) {
  if (!pending) {
    pending = new Promise<void>((done) => {
      const timer = window.setTimeout(firstViewReady, 6000);
      resolve = () => {
        clearTimeout(timer);
        window.removeEventListener('hashchange', firstViewReady);
        resolve = undefined;
        done();
      };
      window.addEventListener('hashchange', firstViewReady);
    });
  }
  let live = true;
  void pending.then(() => { if (live) task(); });
  return () => { live = false; };
}

const now = new Set<Promise<unknown>>();
let line: Promise<unknown> = Promise.resolve();
/** 这一块正等着看：排队的先让它。 */
export function hurry(p: Promise<unknown>) { now.add(p); const end = () => { now.delete(p); }; p.then(end, end); }
/** 画完再取的几块排队，一块取完再取下一块。原来一起要，二十多块在 3G 上占十几秒，这时点「选日子」得排在它们后头（2026-12-28）。 */
export function inTurn(load: () => Promise<unknown>) {
  line = line.then(async () => { await new Promise((r) => setTimeout(r, 60)); /* 刚点了别的页的，等它先开口 */ while (now.size) await Promise.allSettled([...now]); await load(); }).catch(() => {});
}

/** 只调度非当前页的后台预取。节省流量时不下载，慢网把带宽先留给正在看的页面和切页。 */
export function backgroundDelay(normal: number): number | null {
  if (typeof navigator === 'undefined') return normal;
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (net?.saveData) return null;
  if (net?.effectiveType === '2g' || net?.effectiveType === 'slow-2g') return 15000;
  if (net?.effectiveType === '3g') return 6000;
  return normal;
}

/** 只信这次实际传输的入口，避免把内存缓存、离线外壳或省流模式误作高速网络。 */
export function fastEntryTransfer() {
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; rtt?: number; downlink?: number } }).connection;
  if (net?.saveData || navigator.onLine === false || (net?.rtt ?? 0) >= 500 || (net?.downlink ?? Infinity) < 1) return false;
  const url = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
  if (!url || typeof performance.getEntriesByName !== 'function') return false;
  const entry = performance.getEntriesByName(url, 'resource')[0] as PerformanceResourceTiming | undefined;
  return !!entry && entry.transferSize >= 40960 && entry.duration > 0 && entry.duration < 640 /* 入口从 131 KB 瘦到不到 60 KB（2026-12-27），要的网速没变：每秒 64 KB */ &&
    performance.now() - entry.responseEnd < 5000;
}

/** 这台设备上存过东西没有（取回来的黄历、上回看的哪件事、字号、字形、哪一页打开不算）：存过的，画之前要先把后到的几块备齐。 */
export const ownStuff = () => { try { return Object.keys(localStorage).some((k) => /^huangli\.(?!(?:days|ziliao|month|event|often|leafz|digest|hour|soon|talk|last)\.v|(?:zt|fs|start|ent\.last|shun\.from)$)|^wengua\.auth/.test(k)); } catch { return false; } };
/** 先摆着第一屏的（first-hint.js），底下这一页越快画齐越快换上：晚到的几块不排队，一起取。 */
export const eager = () => ownStuff() || !!(globalThis as { __first?: { on?: boolean } }).__first?.on;
const lates = new Set<() => Promise<unknown>>();
/** 存过东西的，画第一眼以前要备齐的一块；没存过的画完再取。 */
export const whenOwn = (load: () => Promise<unknown>) => { lates.add(load); };
export const readyOwn = () => Promise.all([...lates].map((f) => f().catch(() => {})));
