// 在生产构建前加一个本地代理，直接计数浏览器真正发到网络的导航请求。
const { chromium, webkit } = require('playwright');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const assert = require('node:assert/strict');
const upstream = new URL(process.argv[2]);
if (!['localhost','127.0.0.1'].includes(upstream.hostname)) throw Error('仅供本机测试');
const old = process.argv.includes('baseline');
async function run(engine) {
  let installed = false, reads = 0;
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, upstream);
    if (u.origin !== upstream.origin) return res.writeHead(400).end();
    if (installed && /^\/huangli\/app\/(?:index\.html)?$/.test(u.pathname)) {
      reads++;
      if (!u.search) await new Promise(resolve => setTimeout(resolve, 900));
    }
    if (res.destroyed) return;
    const proxy = request(u, { method: req.method, headers: { ...req.headers, host: u.host } }, r => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    proxy.on('error', () => res.writeHead(502).end());
    req.pipe(proxy);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/huangli/';
  const b = await engine.launch();
  try {
    const p = await b.newPage({ locale: 'zh-CN', timezoneId: 'Asia/Tokyo', viewport: { width: 1280, height: 850 } });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + 'app/#/pick');
    await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    if (!await p.evaluate(() => !!navigator.serviceWorker)) {
      assert.notEqual(engine.name(), 'chromium');
      console.log(engine.name(), '环境未提供 Service Worker');
      return;
    }
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.waitForFunction(async () => !!await caches.match('./'));
    installed = true;
    for (const mode of old ? ['normal'] : ['save','slow','touch','normal','wrong','query','file','normal']) {
      await p.goto(base);
      const localOnly = ['save', 'slow', 'touch'].includes(mode);
      if (localOnly) await p.evaluate(mode => {
        Object.defineProperty(navigator, 'connection', { configurable: true, value: {
          saveData: mode === 'save', effectiveType: mode === 'slow' ? '3g' : '4g'
        } });
      }, mode);
      const a = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
      if (mode === 'wrong') {
        await p.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration('/huangli/app/');
          reg.active.postMessage({ type: 'pick-intent', build: 'invalid' });
        });
      } else if (mode === 'touch') {
        await a.dispatchEvent('pointerdown', { pointerType: 'touch', button: 0 });
        await p.waitForTimeout(350);
      } else {
        await p.keyboard.press('Tab');
        await a.focus();
        await p.waitForTimeout(700);
      }
      if (localOnly) assert.equal(await p.locator('head link[href*="/app/assets/"]').count(), 0);
      const before = reads;
      const started = Date.now();
      if (mode === 'query') await a.evaluate(a => a.href = '/huangli/app/?from=test#/pick');
      if (mode === 'file') await a.evaluate(a => a.href = '/huangli/app/index.html#/pick');
      if (mode === 'wrong' || mode === 'touch') await a.evaluate(a => a.click());
      else await p.keyboard.press('Enter');
      await p.waitForURL(/#\/pick/);
      await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
      const nav = await p.evaluate(() => {
        const n = performance.getEntriesByType('navigation')[0];
        return { ttfb: Math.round(n.responseStart), path: location.pathname, search: location.search };
      });
      console.log(JSON.stringify({ browser: engine.name(), mode, requests: reads - before, elapsed: Date.now() - started, ...nav }));
      assert.equal(reads - before, !old && (mode === 'normal' || localOnly) ? 0 : 1, engine.name() + mode);
      if (mode === 'query') assert.equal(nav.search, '?from=test');
      if (mode === 'file') assert.equal(nav.path, '/huangli/app/index.html');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
    server.close();
    server.closeAllConnections();
  }
}
(async () => { for (const engine of [chromium, webkit]) await run(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
