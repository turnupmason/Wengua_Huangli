// 入口或 React 仍在等待时，用户可先选日期。只改当前月历地址，不重发请求或写入个人资料。
(function () {
  if (location.search || !/^#\/pick(?:\?|$)/.test(location.hash)) return;
  setTimeout(function () {
    var box = document.querySelector('#root .boot-lines');
    if (!box || location.search || !/^#\/pick(?:\?|$)/.test(location.hash)) return;
    var hash = location.hash;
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
    note.textContent = fan ? '載入後會打開所選日期。' : '加载后会打开所选日期。';
    function choose(event) {
      if (!field.isConnected || location.hash !== hash || location.search) return;
      var day = field.value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
      if (!valid(day)) {
        if (event.type === 'change' || day.length >= 10) note.textContent = fan ? '請選擇有效日期。' : '请选择有效日期。';
        return;
      }
      q.set('m', day.slice(0, 7));
      q.set('d', day);
      try {
        history.replaceState(history.state, '', '#/pick?' + q);
        hash = location.hash;
        note.textContent = (fan ? '已選 ' : '已选 ') + day;
      } catch (_) {
        note.textContent = fan ? '請在載入後重新選擇。' : '请在加载后重新选择。';
      }
    }
    field.onchange = choose;
    if (!native) field.oninput = choose;
    box.parentElement.removeAttribute('aria-hidden');
    box.textContent = '';
    box.append(title, field, note);
  }, 2800);
})();
