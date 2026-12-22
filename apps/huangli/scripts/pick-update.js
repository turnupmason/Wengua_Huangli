// 发布恰逢用户打开旧入口，旧的选日分包可能已被替换。只有带重试参数的补取
// 也失败时才核对一次官网入口。保留原始异常，让现有重试按钮立即可用。
window.__pickMiss = function (error) {
  var source = location.href;
  var key = 'huangli.pick.update';
  function active() {
    return navigator.onLine !== false && !document.hidden && location.href === source &&
      !location.search && /^#\/pick(?:\?|$)/.test(location.hash) &&
      !document.querySelector('.alm-grid,[role="dialog"],form,textarea,[contenteditable],input:not(#boot-date)');
  }
  async function check() {
    if (!active() || Date.now() - Number(sessionStorage.getItem(key) || 0) < 60000) return;
    var params = new URLSearchParams(location.hash.split('?')[1]);
    for (var name of params.keys()) if (!['e', 'd', 'm'].includes(name)) return;
    var entry = document.querySelector('script[type="module"][src]');
    if (!entry) return;
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 3000);
    try {
      var res = await fetch(location.pathname, {
        cache: 'no-store', redirect: 'error', credentials: 'omit', signal: ctrl.signal
      });
      if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) return;
      var html = await res.text();
      var next = html.match(/<script type="module" crossorigin src="(\.\/assets\/index-[\w-]+\.js)"/);
      if (!next || ctrl.signal.aborted || !active() || new URL(next[1], location.href).href === entry.src) return;
      // 边缘节点版本交替时避免循环。存储不可用时保留手动重试。
      sessionStorage.setItem(key, String(Date.now()));
      location.reload();
    } finally { clearTimeout(timer); }
  }
  check().catch(function () { /* 离线、响应损坏或存储受限，沿用页面原有的重试路径 */ });
  throw error;
};
