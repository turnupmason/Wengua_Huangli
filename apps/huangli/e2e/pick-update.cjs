// 发布期间旧入口引用的分包已下线。只有确认入口换版时才提前恢复，其他情况保留手动重试。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
assert(['127.0.0.1', 'localhost'].includes(base.hostname));

async function check(browser, mode) {
  const p = await browser.newPage({ serviceWorkers: 'block', locale: 'zh-CN' });
  let docs = 0, checks = 0, retries = 0;
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const hash = '#/pick?m=2027-01&d=2027-01-05';
  const alert = p.locator('.alm-state[role=alert] button');
  try {
    const html = await (await p.request.get(base.href)).text();
    await p.route(base.href, async route => {
      if (route.request().resourceType() === 'document') {
        docs++;
        return route.continue();
      }
      checks++;
      if (mode === 'leave') await p.evaluate(() => { location.hash = '#/today'; });
      if (mode === 'editing') await p.evaluate(() => document.body.append(document.createElement('textarea')));
      return route.fulfill({ contentType: 'text/html', body: mode === 'same' ? html :
        html.replace(/assets\/index-[\w-]+\.js/, 'assets/index-nextBuild.js') });
    });
    await p.route(/\/PickView-[\w-]+\.js(?:\?.*)?$/, route => {
      if (mode === 'changed' && docs === 2) return route.continue();
      if (route.request().url().includes('?retry=1')) retries++;
      return route.fulfill({ status: 404, contentType: 'text/plain', body: 'gone' });
    });
    await p.goto(base.href + hash, { waitUntil: 'commit' });
    if (mode === 'changed' || mode === 'loop') {
      await p.waitForEvent('framenavigated', { predicate: f => docs === 2 && f === p.mainFrame(), timeout: 12000 });
      if (mode === 'changed') {
        await p.locator('.alm-cell[aria-pressed=true][data-date="2027-01-05"]').waitFor();
        await p.locator('.alm-side .leaf-yiji').first().waitFor();
      } else await alert.waitFor();
    } else if (mode === 'leave') await p.locator('.today-page').first().waitFor();
    else await alert.waitFor();
    await p.waitForTimeout(300);
    assert.equal(docs, ['changed', 'loop'].includes(mode) ? 2 : 1);
    assert.equal(checks, 1);
    assert.equal(retries, mode === 'loop' ? 2 : 1);
    assert.equal(new URL(p.url()).hash, mode === 'leave' ? '#/today' : hash);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), mode, '文档', docs, '次，版本检查', checks, '次');
  } finally { await p.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const mode of ['changed', 'same', 'loop', 'leave', 'editing']) await check(browser, mode);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
