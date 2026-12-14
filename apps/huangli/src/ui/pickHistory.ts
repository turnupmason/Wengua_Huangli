/** WebKit 连续写入历史过快会抛 SecurityError。先保留页面和所选日，限流解除后只补最后一个地址。 */
export function syncPickHistory(push: boolean, replace: () => void, pending?: (value: boolean) => void) {
  const from = location.href;
  let timer: number | undefined;
  let attempts = 0;
  function write() {
    if (location.href !== from) return;
    try {
      if (push) {
        history.replaceState({ ...history.state, pickFocus: true }, '');
        history.pushState({ pickFocus: true }, '', location.hash);
        push = false;
      }
      replace();
      pending?.(false);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
      if (!attempts) pending?.(true);
      if (++attempts <= 64) timer = window.setTimeout(write, 500);
    }
  }
  write();
  return () => window.clearTimeout(timer);
}
