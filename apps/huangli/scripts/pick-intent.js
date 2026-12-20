// 产品介绍和专题页共用。构建时填入带版本号的静态文件，不读账号、不取日期、不执行应用脚本。
(function () {
  var files = '__PICK_ASSETS__';
  // 不支持原生预取的浏览器可能在导航后再次下载 fetch 的结果。
  var rel = document.createElement('link').relList;
  if (!rel || !rel.supports || !rel.supports('prefetch')) return;
  var pending, target, started = false;
  function cancel() {
    clearTimeout(pending);
    target = null;
  }
  function allowed() {
    var net = navigator.connection;
    return !started && !document.hidden && navigator.onLine !== false &&
      !(net && (net.saveData || /^(slow-2g|2g|3g)$/.test(net.effectiveType) ||
        net.rtt >= 500 || (typeof net.downlink === 'number' && net.downlink < 1)));
  }
  function linkOf(el) {
    return el && el.closest && el.closest('a[href^="/huangli/app/#/pick"]');
  }
  function plan(event) {
    if (!allowed() || (event.type === 'pointerover' && event.pointerType !== 'mouse')) return;
    var link = linkOf(event.target);
    if (!link || target === link) return;
    if (event.type === 'focusin' && !link.matches(':focus-visible')) return;
    cancel();
    target = link;
    pending = setTimeout(function () {
      if (!allowed() || !link.isConnected || target !== link) return;
      started = true;
      files.forEach(function (file) {
        var hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = file;
        hint.crossOrigin = 'anonymous';
        document.head.appendChild(hint);
      });
    }, 150);
  }
  function leave(event) {
    if (target && linkOf(event.target) === target && !target.contains(event.relatedTarget)) cancel();
  }
  document.addEventListener('pointerover', plan);
  document.addEventListener('pointerout', leave);
  document.addEventListener('focusin', plan);
  document.addEventListener('focusout', leave);
  document.addEventListener('visibilitychange', cancel);
  window.addEventListener('pagehide', cancel);
})();
