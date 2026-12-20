// 本地生产构建，模拟主模块迟到，观察重试提示和原请求的恢复。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      const p = await b.newPage({ serviceWorkers: 'block', locale: 'zh-CN', viewport: { width: 320, height: 568 } });
      let resume, count = 0;
      const hold = new Promise(r => { resume = r; });
      await p.route('**/assets/index-*.js', async r => { count++; await hold; await r.continue(); });
      const start = Date.now();
      await p.goto(base + '#/pick?m=2027-01&d=2027-01-15', {waitUntil:'commit'});
      const retry = p.getByRole('button', { name: '重试', exact: true });
      await retry.waitFor({ timeout: 13500 });
      const wait = Date.now() - start;
      assert((await retry.boundingBox()).height >= 44);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
      assert.match(await p.locator('.boot-main p[role=status]').textContent(), /继续等待/);
      resume();
      await p.locator('.alm-cell[data-date="2027-01-15"][aria-pressed=true]').waitFor();
      assert.equal(await retry.count(), 0);
      assert.equal(count, 1);
      console.log(engine.name(), '重试提示', wait, 'ms，原请求恢复，选中日期保留');
      await p.close();
      const late = await b.newPage({ serviceWorkers: 'block', locale: 'zh-CN' });
      let reject;
      const gate = new Promise(r => { reject = r; });
      await late.route('**/assets/index-*.js', async r => { await gate; await r.abort(); });
      await late.goto(base + '#/pick', { waitUntil: 'commit' });
      const button = late.getByRole('button', { name: '重试', exact: true });
      await button.waitFor({ timeout: 13500 });
      await button.focus();
      reject();
      await late.getByText('没打开，可能是网络慢或断了。', { exact: false }).waitFor();
      assert(await button.evaluate(node => document.activeElement === node));
      assert.equal(await button.count(), 1);
      console.log(engine.name(), '迟到的错误更新提示，重试焦点不丢失');
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
