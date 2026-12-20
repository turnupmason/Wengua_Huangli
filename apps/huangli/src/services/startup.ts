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
