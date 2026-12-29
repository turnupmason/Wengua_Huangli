// node e2e/pick-handoff.cjs http://127.0.0.1:53287/huangli/
// 使用真实介绍页和生产构建，截住下一页的 HTML，验证等待提示与恢复。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const intro = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(intro.hostname)) throw Error('仅供本地测试');

async function check(engine, b, fan) {
  const p = await b.newPage({ locale: fan ? 'zh-HK' : 'zh-CN', viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
  const errors = [];
  // WebKit 在刷新、后退时，把取消掉的同源请求也报成「due to access control checks」；同源没有跨站可言，只放过这一种
  p.on('pageerror', e => { if (!/\/huangli\/(app\/)?api\/\S+ due to access control checks/.test(e.message)) errors.push(e.message); });
  const url = new URL(intro);
  if (fan) url.search = '?lang=zh-Hant';
  await p.goto(url.href);
  await p.waitForFunction(() => performance.getEntriesByType('resource').some(e => e.name.includes('pick-intent.js')));
  const action = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
  const status = p.locator('[role=status]').filter({ hasText: /选日历|選日曆|原链|原連/ });
  const hints = p.locator('head link[href*="/app/assets/"]');
  await p.keyboard.press('Tab');
  await action.focus();
  await p.waitForFunction(() => document.querySelectorAll('head link[href*="/app/assets/"]').length === 5);
  const failed = await hints.first().getAttribute('href');
  // 模拟一次预载失败。重新聚焦只补失败文件，再失败不得无限重发。
  await hints.first().dispatchEvent('error');
  assert.equal(await hints.count(), 4);
  async function refocus() {
    await action.evaluate(a => a.blur());
    await action.focus();
    await p.waitForTimeout(550);
  }
  await refocus();
  assert.equal(await hints.count(), 5);
  assert.equal(await hints.last().getAttribute('href'), failed);
  await hints.last().dispatchEvent('error');
  await refocus();
  assert.equal(await hints.count(), 4);

  const dest = new URL(await action.getAttribute('href'), url);
  // 导航未提交时，自动化框架会等导航结束再执行定位器。在原文档里观察实际显示的提示。
  let report;
  const observed = new Promise(resolve => { report = resolve; });
  await p.exposeFunction('reportWait', report);
  await p.evaluate(fan => {
    const messages = [];
    const watch = new MutationObserver(() => {
      const notice = [...document.querySelectorAll('[role=status]')].find(n => /选日历|選日曆|重試/.test(n.textContent));
      if (!notice || !notice.getBoundingClientRect().height) return;
      messages.push(notice.textContent);
      if (fan && !notice.textContent.includes('重試')) return;
      watch.disconnect();
      const pointer = getComputedStyle(notice).pointerEvents;
      if (fan) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      window.reportWait({ messages, pointer, width: document.documentElement.scrollWidth, closed: !notice.isConnected });
    });
    watch.observe(document.body, { subtree: true, childList: true, characterData: true });
  }, fan);
  let resume, seen;
  const gate = new Promise(resolve => { resume = resolve; });
  const requested = new Promise(resolve => { seen = resolve; });
  await p.route(u => u.pathname === dest.pathname, async r => {
    seen();
    await gate;
    await r.continue().catch(() => {});
  });
  try {
    await action.focus();
    const enter = p.keyboard.press('Enter');
    const result = await Promise.race([Promise.all([requested, observed]), p.waitForTimeout(18000)]);
    assert(result, engine + ' 等待时未收到提示');
    const [, state] = result;
    assert.match(state.messages[0], fan ? /開啟/ : /正在打开/);
    assert.equal(state.width, 320);
    assert.equal(state.pointer, 'none');
    assert.equal(state.closed, fan);
    resume();
    await enter;
    await p.locator('.alm-cell:enabled').first().waitFor();
    assert.equal(p.url().split('?')[0], dest.href);
    await p.goBack();
    await action.waitFor();
    assert.equal(await status.count(), 0);
    assert.deepEqual(errors, []);
    console.log(engine.name(), fan ? '繁体取消' : '简体等待', '失败文件限次补取、保留原链接、后退无残留');
  } finally { resume(); await p.close(); }
}
(async () => {
  for (const e of [chromium, webkit]) {
    const b = await e.launch();
    try { for (const fan of [false, true]) await check(e, b, fan); } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
