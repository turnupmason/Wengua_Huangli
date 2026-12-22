// 入口或 React 仍在等待时，用户可先选日期。只改当前月历地址，不重发请求或写入个人资料。
(function () {
  if (location.search || !/^#\/pick(?:\?|$)/.test(location.hash)) return;
  // 正常首屏完成后不再插入控件。弱网或模块卡住时，尽早允许选日。
  var net = navigator.connection;
  // 省流量和慢网不会提前下载页面。先用已经包含在 HTML 内的月历接收选日。
  var limited = net && (net.saveData || /^(slow-2g|2g|3g)$/.test(net.effectiveType) ||
    net.rtt >= 500 || (net.downlink > 0 && net.downlink <= 2.5));
  // 慢网的等待从导航开始计算。WebKit 有时在首段脚本执行前已经花了数秒。
  // 占位 DOM 已在调用脚本之前。若等待已到期，直接交给用户操作，避免繁忙的
  // WebKit 先排入其他任务再处理零毫秒定时器。没有网络提示时仅在严重迟到时启用。
  var elapsed = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
  if (elapsed >= (limited ? 220 : 1500)) show();
  else setTimeout(show, limited ? 220 - elapsed : 550);
  function show() {
    var box = document.querySelector('#root .boot-lines');
    if (!box || location.search || !/^#\/pick(?:\?|$)/.test(location.hash)) return;
    var initial = location.hash;
    var hash = initial;
    var q = new URLSearchParams(hash.split('?')[1]);
    // 仅处理普通月历和公开专题。分享签名、家庭资料、登录回调等由完整应用处理。
    for (var key of q.keys()) if (!['e', 'm', 'd'].includes(key)) return;
    var fan = document.documentElement.dataset.zt === 'fan';
    var field = document.createElement('input');
    field.type = 'date';
    // 部分 WebKit 没有原生日期选择器。数字键盘可直接输入八位，不要求输入横线。
    var native = field.type === 'date';
    if (!native) {
      field.inputMode = 'numeric';
      field.placeholder = fan ? '年月日（8 位數字）' : '年月日（8 位数字）';
      field.maxLength = 10;
    }
    field.min = '__MIN_DAY__';
    field.max = '__MAX_DAY__';
    field.value = q.get('d') || '';
    function valid(day) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < field.min || day > field.max) return false;
      var time = Date.parse(day);
      return isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
    }
    if (!valid(field.value)) field.value = '';
    var title = document.createElement('label');
    title.textContent = fan ? '可以先選日期' : '可以先选日期';
    title.htmlFor = field.id = 'boot-date';
    field.style.cssText = 'display:block;box-sizing:border-box;width:100%;min-width:0;min-height:48px;border:1px solid currentColor;border-radius:10px;padding:8px;color:inherit;background:transparent;font:inherit;font-size:18px;color-scheme:light dark';
    var note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.id = 'boot-date-note';
    field.setAttribute('aria-describedby', note.id);
    note.textContent = fan ? '載入後顯示所選日。' : '加载后显示所选日。';
    // 用 UTC 计算星期和月长，避免夏令时或设备时区让日号错一格。
    var book = document.createElement('div');
    book.className = 'boot-month';
    book.setAttribute('role', 'group');
    book.setAttribute('aria-label', fan ? '公曆選日' : '公历选日');
    // 和 parseRoute 一致，指定月份有效时优先，不误选另一个月的日期。
    var start = q.get('m');
    if (!valid(start + '-01') && start !== field.min.slice(0, 7)) start = field.value.slice(0, 7);
    if (field.value && field.value.slice(0, 7) !== start) field.value = '';
    var initialDay = field.value;
    if (!valid(start + '-01') && start !== field.min.slice(0, 7)) {
      var now = new Date();
      start = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    }
    var month;
    var picked;
    function button(text, label, action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.onclick = action;
      return b;
    }
    // 和正式月历一样，只让一个可选日期进入 Tab 顺序。
    function tabStop(b) {
      var last = book.querySelector('[data-day][tabindex="0"]');
      if (last) last.tabIndex = -1;
      if (b) b.tabIndex = 0;
    }
    function mark(day) {
      if (picked) picked.setAttribute('aria-pressed', 'false');
      picked = book.querySelector('[data-day="' + day + '"]');
      if (picked) picked.setAttribute('aria-pressed', 'true');
      tabStop(picked || book.querySelector('[data-day]:enabled'));
    }
    // 只用随入口到达的公开月份。缺项、旧版本或日期错位时整月退回公历。
    function labels(m, first, offset, count) {
      var row = window.__huangliInitialMonths && window.__huangliInitialMonths[m];
      var size = Math.ceil((offset + count) / 7) * 7;
      if (!row || row.month !== m || row.rules !== '__BOOT_RULES__' || !Array.isArray(row.cells) || row.cells.length !== size) return;
      for (var i = 0; i < size; i++) {
        var c = row.cells[i];
        if (!c || c.date !== new Date(first + (i - offset) * 86400000).toISOString().slice(0, 10) ||
            typeof c.sub !== 'string' || typeof c.huangdao !== 'boolean' || typeof c.baishi !== 'boolean' ||
            !['', 'fest', 'jq', 'month'].includes(c.subKind)) return;
      }
      return row.cells;
    }
    function display(m, day) {
      if (m === month) return mark(day);
      month = m;
      var first = Date.parse(m + '-01');
      var y = Number(m.slice(0, 4)), n = Number(m.slice(5));
      function turn(delta, focus) {
        if (!field.isConnected || location.hash !== hash || location.search) return;
        var next = new Date(Date.UTC(y, n - 1 + delta, 1)).toISOString().slice(0, 7);
        var params = new URLSearchParams(q);
        if (next < field.min.slice(0, 7) || next > field.max.slice(0, 7)) return;
        params.set('m', next);
        params.delete('d');
        try {
          history.replaceState(history.state, '', '#/pick?' + params);
        } catch (_) {
          note.textContent = fan ? '請在載入後重新選擇。' : '请在加载后重新选择。';
          return;
        }
        hash = location.hash;
        q = params;
        field.value = '';
        field.removeAttribute('aria-invalid');
        note.textContent = (fan ? '已選月份 ' : '已选月份 ') + next;
        display(next, '');
        if (focus) {
          var cell = book.querySelector('[data-day="' + focus + '"]');
          if (cell) { cell.focus(); return; }
        }
        var arrow = book.querySelector(delta < 0 ? '.boot-prev' : '.boot-next');
        // 到达可选范围的尽头时让键盘继续选日，不把焦点移到反方向的翻月按钮。
        if (arrow.disabled) book.querySelector('[data-day][tabindex="0"]').focus();
        else arrow.focus({ preventScroll: true });
      }
      var prev = button('‹', fan ? '上個月' : '上个月', function () { turn(-1); });
      var next = button('›', fan ? '下個月' : '下个月', function () { turn(1); });
      prev.className = 'boot-prev';
      next.className = 'boot-next';
      prev.disabled = m <= field.min.slice(0, 7);
      next.disabled = m >= field.max.slice(0, 7);
      var heading = document.createElement('strong');
      heading.textContent = y + '年' + n + '月';
      book.replaceChildren(prev, heading, next);
      var week = '一二三四五六日';
      Array.from(week).forEach(function (w) {
        var label = document.createElement('b');
        label.textContent = w;
        book.appendChild(label);
      });
      var offset = (new Date(first).getUTCDay() + 6) % 7;
      var count = new Date(Date.UTC(y, n, 0)).getUTCDate();
      var cells = labels(m, first, offset, count);
      var names = fan && window.__huangliBootNames;
      book.setAttribute('aria-label', cells ? (fan ? '公曆及農曆選日' : '公历及农历选日') : (fan ? '公曆選日' : '公历选日'));
      book.onkeydown = function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
        var current = e.target.dataset.day;
        var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!current || !step || location.hash !== hash || location.search) return;
        e.preventDefault();
        var date = new Date(Date.parse(current) + step * 86400000).toISOString().slice(0, 10);
        if (!valid(date)) return;
        if (date.slice(0, 7) !== month) turn(Math.sign(step), date);
        else book.querySelector('[data-day="' + date + '"]').focus();
      };
      function add(d) {
        var date = m + '-' + String(d).padStart(2, '0');
        var col = (offset + d - 1) % 7;
        var b = button(String(d), heading.textContent + d + '日 周' + week[col], function () {
          field.value = date;
          choose({ type: 'change' });
        });
        if (d === 1) b.style.gridColumnStart = String(offset + 1);
        var cell = cells && cells[offset + d - 1];
        if (cell && cell.sub) {
          var sub = document.createElement('small');
          sub.textContent = names && Object.prototype.hasOwnProperty.call(names, cell.sub) ? names[cell.sub] : cell.sub;
          if (cell.subKind) sub.className = 'boot-special';
          b.setAttribute('aria-label', b.getAttribute('aria-label') + ' ' + sub.textContent);
          if (cell.subKind === 'month') { b.setAttribute('aria-label', b.getAttribute('aria-label') + '初一'); sub.textContent = '初一'; } // 和正式月历一样写初一（r05-3）
          b.appendChild(sub);
        }
        b.disabled = date < field.min || date > field.max;
        b.dataset.day = date;
        b.tabIndex = -1;
        b.onfocus = function () { tabStop(b); };
        b.setAttribute('aria-pressed', 'false');
        book.appendChild(b);
      }
      for (var i = 1; i <= count; i++) add(i);
      mark(day);
    }
    function choose(event) {
      if (!field.isConnected || location.hash !== hash || location.search) return;
      var day = field.value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
      if (!valid(day)) {
        // 清空或改写时撤销这次临时选择，保留进入时的月份、专题和指定日期。
        if (hash !== initial) {
          try {
            history.replaceState(history.state, '', initial);
            hash = initial;
          } catch (_) {
            note.textContent = fan ? '請在載入後重新選擇。' : '请在加载后重新选择。';
            return;
          }
        }
        q = new URLSearchParams(initial.split('?')[1]);
        display(start, initialDay);
        var invalid = !!field.value && (event.type === 'change' || day.length >= (day.includes('-') ? 10 : 8));
        field.setAttribute('aria-invalid', String(invalid));
        note.textContent = invalid ? (fan ? '請選擇有效日期。' : '请选择有效日期。') :
          (fan ? '載入後會打開原來的頁面。' : '加载后会打开原来的页面。');
        return;
      }
      field.removeAttribute('aria-invalid');
      q.set('m', day.slice(0, 7));
      q.set('d', day);
      try {
        var next = '#/pick?' + q;
        if (next !== hash) history.replaceState(history.state, '', next);
        hash = location.hash;
        display(day.slice(0, 7), day);
        note.textContent = (fan ? '已選 ' : '已选 ') + day;
      } catch (_) {
        note.textContent = fan ? '請在載入後重新選擇。' : '请在加载后重新选择。';
      }
    }
    field.onchange = choose;
    field.oninput = choose;
    box.parentElement.removeAttribute('aria-hidden');
    box.textContent = '';
    box.parentElement.classList.add('boot-picker');
    box.append(title, field, note, book);
    display(start, initialDay);
  }
})();
