// 启动页等到目标日期的日签和时辰或目标月历到齐再取后台资源。直接进其他栏目、切页或请求失败时不一直等。
let resolve: (() => void) | undefined;
let pending: Promise<void> | undefined;

export function firstViewReady() {
  resolve?.();
}

export function afterFirstView(task: () => void) {
  if (!pending) {
    pending = new Promise<void>((done) => {
      if (location.hash && !/^#\/(?:today|pick)(?:\?|$)/.test(location.hash)) return done();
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
