// 生产入口回访：验证不同引擎的响应头、首批请求和跨页缓存。使用临时浏览器，禁用离线外壳以单测 HTTP 缓存。
// node e2e/pick-react-revisit.cjs https://wengualabs.com/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost', 'wengualabs.com'].includes(base.hostname)) throw Error('仅供黄历入口复测');
async function check(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', locale: 'zh-CN' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const react = /\/assets\/react-[\w-]+\.js$/;
    let first;
    for (const [i, route] of ['', '?e=banjia', '?e=kaiye', '', '?e=jiaqu', '?e=kaoshi', ''].entries()) {
      if (i) await page.goto('about:blank');
      const response = await page.goto(base + '#/pick' + route, { waitUntil: 'commit', timeout: 60000 });
      const link = response.headers().link || '';
      assert.equal(response.status(), 200);
      assert.equal(link.includes('/react-'), engine === chromium, engine.name() + ' ' + link);
      await page.waitForFunction(() => document.querySelectorAll('.alm-grid .alm-cell:enabled').length >= 7 /* 月底只剩最后一两周 */, null, { timeout: 60000 });
      const assets = await page.evaluate(() => performance.getEntriesByType('resource')
        .filter(r => r.name.includes('/assets/')).map(r => [r.name, r.transferSize]));
      const rows = assets.filter(([name]) => react.test(name));
      assert.equal(rows.length, 1, JSON.stringify(rows));
      const [name, bytes] = rows[0];
      if (!i) first = name;
      assert.equal(name, first);
      console.log(engine.name(), i, name.split('/').pop(), bytes);
      if (i) assert.equal(bytes, 0, '回访重复传输 React');
      assert.deepEqual(errors, []);
    }
  } finally { await browser.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
