// 在发布包上模拟边缘节点临时返回错误正文。不能依赖同一地址再次 import 会发请求。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
assert(['127.0.0.1', 'localhost', 'wengualabs.com'].includes(base.hostname));

async function check(b, mode) {
  const p = await b.newPage({ locale: 'zh-CN', serviceWorkers: 'block', viewport: { width: 360, height: 780 } });
  const requests = [], errors = [];
  let docs = 0;
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', req => { if (req.resourceType() === 'document') docs++; });
  try {
    await p.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    await p.route(/\/PickView-[\w-]+\.js(?:\?.*)?$/, async r => {
      const url = new URL(r.request().url());
      requests.push(url.pathname + url.search);
      if (mode === 'leave') await p.evaluate(() => { location.hash = '#/today'; });
      if (mode === 'normal' || (url.search && mode !== 'broken')) return r.continue();
      return r.fulfill({ contentType: mode === 'html' ? 'text/html' : 'text/javascript',
        body: mode === 'html' ? '<!doctype html>' : 'export const PickView = (' });
    });
    const hash = '#/pick?m=2027-01&d=2027-01-05';
    await p.goto(base + hash, { timeout: 60000 });
    if (mode === 'broken') await p.locator('.alm-state[role=alert] button').waitFor();
    else if (mode === 'leave') await p.locator('.today-page').first().waitFor();
    else {
      await p.locator('.alm-cell[aria-pressed=true][data-date="2027-01-05"]').waitFor();
      await p.locator('.alm-side .leaf-yiji').first().waitFor();
      assert.equal(new URL(p.url()).hash, hash);
    }
    assert.equal(docs, 1);
    const retried = requests.filter(x => x.endsWith('?retry=1'));
    assert.equal(retried.length, mode === 'normal' || mode === 'leave' ? 0 : 1);
    if (retried.length) assert.equal(retried[0], requests[0] + '?retry=1');
    if (mode === 'normal') assert.equal(requests.length, 1);
    assert.deepEqual(errors, []);
    console.log(b.browserType().name(), mode, requests.length, '次请求，补取', retried.length, '次，无整页刷新');
  } finally { await p.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try { for (const mode of ['normal', 'truncated', 'html', 'broken', 'leave']) await check(b, mode); }
    finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
