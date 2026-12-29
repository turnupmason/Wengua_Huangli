// 首段 HTML 可能已允许选日。农历到齐后仅补文字，不重建按钮或打断键盘焦点。
(function () {
  function labels(book) {
    var m = book.dataset.month;
    var first = Date.parse(m + '-01');
    var offset = (new Date(first).getUTCDay() + 6) % 7;
    var days = book.querySelectorAll('[data-day]');
    var count = days.length;
    var row = window.__huangliInitialMonths && window.__huangliInitialMonths[m];
    var size = Math.ceil((offset + count) / 7) * 7;
    if (!row || row.month !== m || row.rules !== '__BOOT_RULES__' || !Array.isArray(row.cells) || row.cells.length !== size) return;
    for (var i = 0; i < size; i++) {
      var c = row.cells[i];
      if (!c || c.date !== new Date(first + (i - offset) * 86400000).toISOString().slice(0, 10) ||
          typeof c.sub !== 'string' || typeof c.huangdao !== 'boolean' || typeof c.baishi !== 'boolean' ||
          !['', 'fest', 'jq', 'month'].includes(c.subKind)) return;
    }
    var fan = document.documentElement.dataset.zt === 'fan';
    var names = fan && window.__huangliBootNames;
    book.setAttribute('aria-label', fan ? '公曆及農曆選日' : '公历及农历选日');
    days.forEach(function (b, index) {
      var cell = row.cells[offset + index];
      if (cell && cell.sub) {
        var sub = document.createElement('small');
        sub.textContent = names && Object.prototype.hasOwnProperty.call(names, cell.sub) ? names[cell.sub] : cell.sub;
        if (cell.subKind) sub.className = 'boot-special';
        b.setAttribute('aria-label', b.getAttribute('aria-label') + ' ' + sub.textContent);
        if (cell.subKind === 'month') { b.setAttribute('aria-label', b.getAttribute('aria-label') + '初一'); sub.textContent = '初一'; } // 和正式月历一样写初一（r05-3）
        b.appendChild(sub);
      }
    });
  }
  window.__huangliLabelMonth = labels;
  var book = document.querySelector('#root .boot-month');
  if (book) labels(book);
})();
