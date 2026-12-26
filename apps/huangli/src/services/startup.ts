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
  return !!entry && entry.transferSize >= 65536 && entry.duration > 0 && entry.duration < 1000 &&
    performance.now() - entry.responseEnd < 5000;
}
