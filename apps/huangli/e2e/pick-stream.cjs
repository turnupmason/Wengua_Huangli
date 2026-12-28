// node e2e/pick-stream.cjs http://127.0.0.1:端口/huangli/app/
// 分别扣住 HTML 后半段和主模块。公历先可键盘操作，农历补齐不抢焦点，最后由 React 接管。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { once } = require('node:events');
const base = new URL(process.argv[2]);
assert(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname));
const bytes = readFileSync('dist/index.html');
const html = bytes.toString();
const cut = Buffer.byteLength(html.slice(0, html.indexOf('window.__huangliInitialMonths = '))); // 月历资料之前断开
const first = bytes.subarray(0, cut).toString();
assert(first.includes('window.__huangliBootUI();delete window.__huangliBootUI;</script>'));
assert(!first.includes('window.__huangliInitialMonths = '));
const months = JSON.parse(html.match(/window.__huangliInitialMonths = (\{[^;]+\});/)[1]);
const [a, b] = Object.keys(months).sort();
const day = b + '-15';
const main = new URL(html.match(/<script type="module" crossorigin src="([^"]+)"/)[1], base);

async function run(engine) {
  let resume, boot;
  const rest = new Promise(r => { resume = r; });
  const entry = new Promise(r => { boot = r; });
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, base);
    if (u.origin !== base.origin) return res.writeHead(400).end();
    if (u.pathname === base.pathname) {
      res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
      res.write(bytes.subarray(0, cut));
      await rest;
      return res.end(bytes.subarray(cut));
    }
    if (u.href === main.href) await entry;
    try {
      const r = await fetch(u);
      res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'text/plain' });
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch { res.writeHead(502).end(); }
  });
  const browser = await engine.launch();
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const p = await browser.newPage({ locale: 'zh-TW', serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
      localStorage.setItem('huangli.fs', '超大');
    });
    await p.goto('http://127.0.0.1:' + server.address().port + base.pathname + '#/pick?m=' + a, { waitUntil: 'commit' });
    const grid = p.locator('.boot-month');
    await grid.locator('.boot-next').press('Enter');
    assert.equal(await p.locator('.boot-head').innerText(), '問卦•黃曆');
    await grid.locator('[data-day="' + b + '-08"]').press('ArrowDown');
    await p.keyboard.press('Enter');
    assert.equal(await p.locator('#boot-date').inputValue(), day);
    assert.equal(await grid.locator('small').count(), 0);
    const picked = grid.locator('[data-day="' + day + '"]');
    const before = await picked.elementHandle();
    resume();
    await picked.locator('small').waitFor();
    assert(await before.evaluate(el => el === document.activeElement && el.getAttribute('aria-pressed') === 'true'));
    assert((await picked.getAttribute('aria-label')).endsWith(await picked.locator('small').innerText()));
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    boot();
    await p.locator('.alm-grid [aria-pressed=true][data-date="' + day + '"]').waitFor();
    await p.locator('.alm-side .leaf-yiji').first().waitFor({ state: 'attached' });
    assert.equal(await p.locator('.alm-side .leaf-day').first().innerText(), '15');
    assert.deepEqual(errors, []);
    console.log(engine.name(), '前 16 KiB 翻月及选日，农历保留焦点，正式宜忌日期一致');
  } finally {
    resume(); boot(); await browser.close(); server.close(); server.closeAllConnections();
  }
}
(async () => { for (const engine of [chromium, webkit]) await run(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
