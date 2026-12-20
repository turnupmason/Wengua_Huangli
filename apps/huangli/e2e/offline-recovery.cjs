// npm run build 后，用本地开发服务器提供 API、dist 提供页面，实测 Service Worker 和断网重开。
// node e2e/offline-recovery.cjs http://127.0.0.1:52785
const { chromium } = require('playwright');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const upstream = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(upstream.hostname)) throw Error('仅供本地测试');
const dir = path.resolve(__dirname, '../dist');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let unavailable = false, stallEntry = false;
const server = createServer(async (req, res) => {
  const u = new URL(req.url, upstream);
  if (u.origin !== upstream.origin) return res.writeHead(400).end();
  // 构建官网时 API 在 /huangli/api，普通构建在 /api。
  if (u.pathname.startsWith('/huangli/api/')) u.pathname = u.pathname.slice('/huangli'.length);
  if (u.pathname.startsWith('/api/')) {
    const proxy = request(u, { method: req.method, headers: { ...req.headers, host: upstream.host } }, r => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    proxy.on('error', () => res.writeHead(502).end());
    return req.pipe(proxy);
  }
  const local = u.pathname.replace(/^\/huangli\/app\//, '/');
  if (local === '/' && !u.search && stallEntry) return;
  if (local === '/' && u.search === '?wait') return; // TCP 连接未断但服务器一直不回正文
  if (local === '/' && ['?partial', '?cut'].includes(u.search)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': 4096 });
    res.write('<!doctype html><title>partial</title>');
    if (u.search === '?cut') setTimeout(() => res.destroy(), 80);
    return;
  }
  if (local === '/' && u.search === '?gone') return res.writeHead(404).end('gone');
  if (unavailable && local === '/') return res.writeHead(503).end('temporarily unavailable');
  const file = path.resolve(dir, '.' + (local === '/' ? '/index.html' : local));
  if (!file.startsWith(dir + path.sep)) return res.writeHead(400).end();
  try {
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(buf);
  } catch { res.writeHead(404).end(); }
});
(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/huangli/app';
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ timezoneId: 'Asia/Shanghai', locale: 'zh-CN', viewport: { width: 320, height: 844 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/#/today?d=2026-12-24');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller && !!document.querySelector('.leaf-gz') && localStorage.getItem('huangli.ziliao.v14')?.includes('2026-12-24'));
    const gz = page.locator('.leaf-gz').first();
    const first = await gz.innerText();
    unavailable = true;
    const response = await page.reload();
    assert.equal(response.status(), 200);
    assert.equal(await gz.innerText(), first);
    unavailable = false;
    console.log('入口 503 时可读缓存日签');

    stallEntry = true;
    const returning = await page.context().newPage();
    try {
      const response = await returning.goto(base + '/#/pick', { waitUntil: 'commit', timeout: 7000 });
      assert(response.fromServiceWorker() && response.ok());
      await returning.locator('.alm-grid .alm-cell:enabled').first().waitFor();
      const elapsed = await returning.evaluate(() => performance.getEntriesByType('navigation')[0].responseStart);
      assert(elapsed < 1400, '普通回访不应继续等到原来的 1.5 秒超时，实测 ' + elapsed);
      console.log('已缓存的选日历回访，入口无响应，首字节', Math.round(elapsed), 'ms');
    } finally {
      stallEntry = false;
      await returning.close();
    }
    const t = Date.now();
    const recovered = await page.goto(base + '/?wait#/today?d=2026-12-24', { timeout: 12000 });
    assert.equal(recovered.status(), 200);
    assert(recovered.fromServiceWorker());
    assert.equal(await gz.innerText(), first);
    console.log('入口无响应时恢复日签', Date.now() - t, 'ms');
    for (const query of ['partial', 'cut']) {
      const nav = await page.goto(base + '/?' + query + '#/today?d=2026-12-24', { timeout: 7000 });
      assert(nav.fromServiceWorker());
      assert.equal(await gz.innerText({ timeout: 5000 }), first);
      console.log(query, '响应头到达、正文挂起或截断时恢复日签');
    }
    const gone = await page.goto(base + '/?gone');
    assert.equal(gone.status(), 404, '不能用本地外壳掩盖 404');
    await page.goto(base + '/?test=return#/today?d=2026-12-24');
    await gz.waitFor();
    const keys = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async k => (await caches.open(k)).keys()))).flat().map(r => r.url));
    assert(!keys.some(url => url.includes('?test=return')), '带查询参数的导航不能写进离线外壳');
    await page.goto(base + '/#/today?d=2026-12-24');
    await gz.waitFor();

    await page.context().setOffline(true);
    await page.reload();
    assert.equal(await gz.innerText(), first);
    console.log('断网重载已存日签通过');
    await page.evaluate(() => { location.hash = '#/today?d=1998-03-07'; });
    await page.getByText(/网络断了/).first().waitFor();
    assert.equal(await gz.count(), 0, '无缓存日期不可沿用上一日的干支');
    await page.context().setOffline(false);
    await gz.waitFor();
    assert.notEqual(await gz.innerText(), first);
    console.log('断网切日、重连自动重试通过');
    // 模拟此前浏览了多个未来日期，缓存的日期均晚于正在查询的日期。
    await page.evaluate(() => {
      for (const key of ['huangli.days.v2', 'huangli.ziliao.v14']) {
        const map = JSON.parse(localStorage.getItem(key));
        const [sample] = Object.keys(map);
        const full = {};
        for (let i = 10; i < 22; i++) full[sample.replace(/\d{4}-\d{2}-\d{2}/, '2031-01-' + i)] = { date: '2031-01-' + i };
        localStorage.setItem(key, JSON.stringify(full));
      }
      location.hash = '#/today?d=1992-02-29';
    });
    await page.reload();
    await gz.waitFor();
    await page.locator('.today-hours').waitFor();
    const old = await gz.innerText();
    await page.waitForTimeout(1100);
    const stored = await page.evaluate(() => ['huangli.days.v2', 'huangli.ziliao.v14'].map(k => Object.keys(JSON.parse(localStorage.getItem(k))).some(x => x.includes('1992-02-29'))));
    assert.deepEqual(stored, [true, true], '缓存已满时保留刚看的历史日期和时辰');
    await page.context().setOffline(true);
    await page.reload();
    assert.equal(await gz.innerText(), old);
    const urls = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname)))).flat());
    assert.ok(urls.some(x => x.endsWith('.js')));
    assert.ok(!urls.some(x => /\/(api|kb|daily)\//.test(x)));
    assert.deepEqual(errors, []);
    console.log('历史日期、缓存淘汰、接口及典籍缓存边界通过');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { server.close(); server.closeAllConnections(); });
