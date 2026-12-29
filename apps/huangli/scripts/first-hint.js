// 头一回来的手机：先把构建时画好的第一屏摆上（scripts/build-first.ts），页面脚本到了再接过去（src/services/first.ts）。
// 只给什么都还没存过的人：填过生日、选过事、调过字号的，第一句要按他算，不能先摆一句再换。
(function () {
  try {
    var conf = '__FIRST__'.split(','), page = '__PAGES__'[location.hash || '#/today'], html = document.documentElement, i;
    if (conf.length < 2 || !page || location.search || navigator.onLine === false || innerWidth > 680 || !matchMedia('(pointer: coarse)').matches /* 电脑上缩窄的窗口没有「罗盘」，字对不上，要白等 8 秒 */ || (history.state && history.state.mine)) return; // 存过、被清掉了的，第一屏要多说一句
    for (i = 0; i < localStorage.length; i++) if (/^(huangli\.|wengua\.auth)/.test(localStorage.key(i))) return;
    var zone = Intl.DateTimeFormat().resolvedOptions().timeZone, now = new Date(), fan = /^zh-(hk|tw|mo|hant)(-|$)/i.test(navigator.language || '');
    // 繁体的手机只认「时区@语言」那几条，别的只认光写时区的；选字按地区，港台各画各的
    if (conf.indexOf(fan ? zone + '@' + navigator.language : zone) < 1) return;
    var day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    var F = window.__first = { hash: location.hash };
    F.ready = new Promise(function (done) {
      var waiting = 1, data;
      function sheet(name, rel) {
        var l = document.createElement('link');
        l.rel = rel; l.crossOrigin = ''; l.href = './assets/' + name;
        if (rel === 'preload') l.as = 'style';
        return l;
      }
      // 这一页自己的样式，排在主样式后面（和 Vite 插的次序一样，它见到有了就不再插）
      var own = '__FIRST_CSS__'[page.split('-')[0]];
      own.forEach(function (n) { document.head.appendChild(sheet(n, 'preload')); });
      function show() {
        var root = document.getElementById('root'), s = data && data.html[data.at[new Date().getHours()]];
        if (waiting || !s || !root || F.on || F.off || location.hash !== F.hash) return;
        var box = document.createElement('div');
        box.id = 'first';
        box.innerHTML = s;
        // 脚本还没到，点了先记着、说一声，接过去时补点
        box.addEventListener('click', function (e) {
          e.preventDefault();
          var all = 'a, button, summary', hit = e.target.closest(all);
          if (hit) {
            var key = function (x) { return x.tagName + (x.getAttribute('aria-label') || x.textContent); };
            F.tap = [key(hit), Array.from(box.querySelectorAll(all)).filter(function (x) { return key(x) === key(hit); }).indexOf(hit)];
          }
          html.dataset.first = 'wait';
        }, true);
        if (fan) html.lang = 'zh-Hant'; // 字体、标点的位置跟着它走（fanti.ts 也这么设）
        root.after(box);
        // 日期框上盖的那行字照框的留白和字体（DateBox.tsx 同一套），构建时量不到
        box.querySelectorAll('.zh-in-show').forEach(function (o) {
          var c = getComputedStyle(o.previousElementSibling);
          Object.assign(o.style, { paddingLeft: 'calc(' + c.paddingLeft + ' + ' + c.borderLeftWidth + ')', paddingRight: 'calc(' + c.paddingRight + ' + ' + c.borderRightWidth + ')', fontSize: c.fontSize, fontFamily: c.fontFamily, fontWeight: c.fontWeight });
        });
        html.dataset.first = document.querySelector('.boot-main p button') ? 'wait' : '';
        F.on = true;
        done(true);
      }
      document.addEventListener('load', function (e) {
        if (e.target.tagName === 'LINK' && e.target.hasAttribute('data-boot-css')) {
          waiting = own.length;
          own.forEach(function (n) { var l = sheet(n, 'stylesheet'); l.onload = function () { waiting--; show(); }; document.body.appendChild(l); });
          show();
        }
      }, true);
      fetch('./daily/' + conf[0] + '/' + zone.replace('/', '_') + '-' + day + '-' + page + '.json')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (x) { data = x; if (x) show(); else done(false); }, function () { done(false); });
      setTimeout(done, 6000, false);
    });
  } catch (_) { /* 读不了本机存储的照旧等脚本 */ }
})();
