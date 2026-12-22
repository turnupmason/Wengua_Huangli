// 产品介绍和专题页共用。构建时填入带版本号的静态文件，不读账号、不取日期、不执行应用脚本。
(function () {
  var files = '__PICK_ASSETS__';
  // WebKit 不支持 prefetch 时，按目标页相同的类型和 CORS 模式预载带哈希的文件。
  // 不用 fetch 模拟预取，避免跨页面重复传输。预载只在明确意图持续后启用。
  var rel = document.createElement('link').relList;
  if (!rel || !rel.supports) return;
  var prefetch = rel.supports('prefetch');
  if (!prefetch && !rel.supports('preload')) return;
  // 预载失败只在用户再次明确指向选日入口时补一次，已成功的文件不再请求。
  var registration, waitingLink, checkedAt;
  var pending, reactTimer, target, attempts = Object.create(null);
  function cancel() {
    clearTimeout(pending);
    clearTimeout(reactTimer);
    target = waitingLink = null;
  }
  function allowed() {
    var net = navigator.connection;
    return !document.hidden && navigator.onLine !== false &&
      !(net && (net.saveData || /^(slow-2g|2g|3g)$/.test(net.effectiveType) ||
        net.rtt >= 500 || (typeof net.downlink === 'number' && net.downlink < 1)));
  }
  function linkOf(el) {
    return el && el.closest && el.closest('a[href^="/huangli/app/#/pick"]');
  }
  // 桌面用户明确悬停时，只提示浏览器预取同源的公共入口。带日期的片段仍由目标页解析。
  // 不执行页面脚本，省流量、触屏、慢网和不支持的浏览器均不发请求。
  var documentHint;
  function hintEntry(link) {
    if (documentHint || !prefetch || !window.HTMLScriptElement ||
        !/^#\/pick(?:\?e=[a-z]+(?:&m=\d{4}-\d{2}(?:&d=\d{4}-\d{2}-\d{2})?)?)?$/.test(link.hash) ||
        !window.HTMLScriptElement.supports || !window.HTMLScriptElement.supports('speculationrules') ||
        !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var rules = document.createElement('script');
    rules.type = 'speculationrules';
    // 浏览器按完整导航地址复用预取。省略片段时，同一入口会在点击后重新请求。
    rules.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: ['/huangli/app/' + link.hash] }] });
    document.head.appendChild(rules);
    documentHint = rules;
  }
  function plan(event) {
    if (document.hidden || (event.type === 'pointerover' && event.pointerType !== 'mouse')) return;
    var link = linkOf(event.target);
    // 快速点击常在悬停计时前完成。只对主键无修饰的鼠标按下提前启动，不拦截跳转。
    var press = event.type === 'pointerdown';
    if (!link || (!press && target === link)) return;
    if (press && (event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented)) return;
    if (event.type === 'focusin' && !link.matches(':focus-visible')) return;
    cancel();
    target = link;
    var earlyReact;
    function prepare(reactOnly) {
      if (document.hidden || !link.isConnected || target !== link) return;
      // 已安装用户可直接使用刚由本页确认版本的公开外壳。初访不安装离线外壳。
      try {
        if (!reactOnly && navigator.serviceWorker) {
          // 同一次悬停、按下和键盘聚焦共用查询。已通知的同版外壳也无须在点击时再唤醒。
          // 页面恢复或浏览器迟迟不返回时允许新查询，过期的回调不能覆盖新操作。
          waitingLink = link;
          var now = performance.now();
          if (checkedAt == null || now - checkedAt >= 1500) {
            var lookup = navigator.serviceWorker.getRegistration('/huangli/app/');
            registration = lookup;
            checkedAt = now;
            lookup.then(function (reg) {
              if (registration !== lookup) return;
              if (!reg || !reg.active) return;
              if (!target || target !== waitingLink || !target.isConnected || document.hidden) {
                checkedAt = undefined;
                return;
              }
              reg.active.postMessage({ type: 'pick-intent', build: '__PICK_BUILD__' });
            }).catch(function () { if (registration === lookup) checkedAt = undefined; });
          }
        }
      } catch (_) { /* 隐私模式可能禁止访问离线注册，仍允许原生预取 */ }
      // 本机的同版缓存无需下载。省流量、弱网和触控按下时只通知已安装的外壳。
      if (!allowed() || (press && event.pointerType !== 'mouse')) return;
      if (!press && !reactOnly && event.type === 'pointerover') hintEntry(link);
      // 专题不抢日签带宽。用户随后改去普通月历时，只补这一份文件。
      var query = new URLSearchParams(link.hash.split('?')[1]);
      var needsLeaf = !query.get('e') || query.get('e') === 'all' || query.has('d');
      var queue = files;
      files = [];
      queue.forEach(function (file) {
        if (file === earlyReact || (reactOnly && file.indexOf('/react-') === -1) ||
            (!needsLeaf && file.indexOf('/AlmanacLeaf-') !== -1)) {
          files.push(file);
          return;
        }
        // 首段若失败，只在下一次明确操作时重试，不能在第二段自动再请求。
        if (reactOnly) earlyReact = file;
        attempts[file] = (attempts[file] || 0) + 1;
        var hint = document.createElement('link');
        hint.rel = prefetch ? 'prefetch' : 'preload';
        if (!prefetch) {
          hint.as = /[.]css$/.test(file) ? 'style' : 'script';
          // WebKit 同批预载时给共用的 React 留出优先级，其他分包仍等明确按下再提高。
          hint.setAttribute('fetchpriority', press || file.indexOf('/react-') !== -1 ? 'high' : 'low');
        }
        hint.href = file;
        hint.crossOrigin = 'anonymous';
        hint.onerror = function () {
          hint.onerror = null;
          hint.remove();
          if (attempts[file] < 2) files.push(file);
        };
        document.head.appendChild(hint);
      });
    }
    // 受限网络不启动任何资源预取，可立即通知本机已安装的同版外壳。
    // 键盘快速回车时也能赶在导航前送到，不等待鼠标悬停计时。
    if (press || !allowed()) prepare();
    // 只有 preload 的浏览器可能在跨页时取消第二个计时器，导致只命中 React。
    // 保留一次意图确认，在同一个任务内按 React 优先的顺序发出整组低优先级提示。
    else if (!prefetch) pending = setTimeout(prepare, 80);
    else {
      // 给共用且跨版本可缓存的 React 先留一小段下载时间。快速划过、触屏和省流量不预取。
      // 按下时取消两段计时并立即补齐剩余文件，不重新插入已开始的请求。
      if (files.some(function (file) { return file.indexOf('/react-') !== -1; })) {
        reactTimer = setTimeout(function () { prepare(true); }, 80);
      }
      pending = setTimeout(prepare, 150);
    }
  }
  function leave(event) {
    if (target && linkOf(event.target) === target && !target.contains(event.relatedTarget)) cancel();
  }
  // 保留浏览器原生跳转。连接较慢时给出反馈，取消、离开、后退都清除状态。
  var feedback, warning, hide, notice;
  function clearNotice() {
    clearTimeout(feedback);
    clearTimeout(warning);
    clearTimeout(hide);
    if (notice) notice.remove();
    notice = null;
  }
  function opening(event) {
    clearNotice();
    var link = linkOf(event.target);
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    var fan = /^zh-(Hant|TW|HK|MO)/i.test(document.documentElement.lang) || /[?&]lang=zh-Hant(?:&|$)/i.test(location.search);
    feedback = setTimeout(function () {
      if (event.defaultPrevented || document.hidden || !link.isConnected) return;
      notice = document.createElement('div');
      notice.setAttribute('role', 'status');
      notice.style.cssText = 'position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 32px);box-sizing:border-box;padding:10px 16px;background:#1b302c;color:white;border-radius:12px;z-index:1000;pointer-events:none;font:16px/1.5 system-ui';
      document.body.appendChild(notice);
      notice.textContent = fan ? '正在開啟選日曆…' : '正在打开选日历…';
      warning = setTimeout(function () {
        notice.textContent = fan ? '開啟較慢，可再點一次原連結重試。' : '打开较慢，可再点一次原链接重试。';
      }, 5000);
      hide = setTimeout(clearNotice, 12000);
    // 不支持 prefetch 或明确省流量时，尽早反馈已接收的点击。保留原生跳转和取消语义。
    }, !allowed() ? 0 : !prefetch ? 120 : 700);
  }
  document.addEventListener('click', opening);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') clearNotice(); });
  window.addEventListener('pagehide', clearNotice);
  window.addEventListener('pageshow', function () { registration = checkedAt = undefined; clearNotice(); });
  document.addEventListener('visibilitychange', clearNotice);
  document.addEventListener('pointerover', plan);
  document.addEventListener('pointerdown', plan);
  document.addEventListener('pointerout', leave);
  document.addEventListener('focusin', plan);
  document.addEventListener('focusout', leave);
  document.addEventListener('visibilitychange', cancel);
  window.addEventListener('pagehide', cancel);
})();
