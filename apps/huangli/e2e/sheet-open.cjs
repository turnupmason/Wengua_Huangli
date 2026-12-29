// 定了稿的单子存在本机，打开它不等网络：接口全挂住、慢网、分包挂住、分包断掉、断网各开一次。
// node e2e/sheet-open.cjs [构建目录，默认 dist]      用的是构建好的页面，不用开发服务器
const { chromium, webkit } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path'); const assert = require('node:assert/strict');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '../dist'));
const c = require('./ios-tap/sheets.json').建房安葬, hash = `#/pro?c=${c.id}&print=client&v=1`;
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let rule = () => 0; // 给文件名，回：毫秒＝晚这么久；'hang'＝一直不回；'cut'＝断掉
const got = [];
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname;
  if (p.startsWith('/api/')) return; // 接口从头到尾不回
  const how = rule(p); got.push(p);
  if (how === 'hang') return;
  if (how === 'cut') return r.destroy();
  if (how) await new Promise((ok) => setTimeout(ok, how));
  try { const b = await readFile(path.join(dir, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': mime[path.extname(p)] || 'text/html', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
(async () => {
  await new Promise((ok) => server.on('listening', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  for (const [name, B] of [['webkit', webkit], ['chromium', chromium]]) {
    const b = await B.launch();
    const fresh = async (sw = 'block') => { const x = await b.newContext({ viewport: { width: 402, height: 874 }, serviceWorkers: sw }); await x.addInitScript((v) => { localStorage.setItem('huangli.pro.v1', v); window.printed = 0; window.print = () => { window.printed++; dispatchEvent(new Event('beforeprint')); }; }, JSON.stringify([c])); return x; };
    const time = async (page) => { const t = Date.now(); await page.goto(base + hash, { waitUntil: 'commit' }); await page.waitForSelector('.print-sheet', { timeout: 30000 }); return Date.now() - t; };
    const one = async (say, f, how, sw) => { rule = how; const x = await fresh(sw), page = await x.newPage(); try { console.log(`✓ ${name} ${say}：${await f(page, x)}`); } finally { await x.close(); } };
    await one('接口全不回', async (p) => { const t = await time(p); assert(t < 5000, `${t} 毫秒`); await p.getByRole('button', { name: '打印或保存' }).click(); await p.waitForFunction(() => window.printed === 1, null, { timeout: 3000 }); return `${t} 毫秒，第一下就叫到打印`; }, () => 0);
    await one('慢网（每个文件晚 0.3 秒，一次只能取 6 个）', async (p) => { const t = await time(p); return `${t} 毫秒`; }, (f) => (/assets/.test(f) ? 300 : 0));
    await one('字体一直不回，照样点得了打印', async (p) => { await time(p); await p.getByRole('button', { name: '打印或保存' }).click(); const busy = await p.getByRole('button', { name: '正在准备…' }).count(); await p.waitForFunction(() => window.printed === 1, null, { timeout: 3000 }); return busy ? '先写「正在准备…」，再叫到打印' : '马上叫到打印'; }, (f) => (/woff2/.test(f) ? 'hang' : 0));
    await one('单子那块挂住', async (p) => { const t = Date.now(); await p.goto(base + hash, { waitUntil: 'commit' }); const again = p.getByRole('button', { name: /刷新重试|再试一次/ }); await again.waitFor({ timeout: 15000 }); const at = Date.now() - t; assert(at < 8500, `${at} 毫秒才给重试`); rule = () => 0; await again.click(); await p.waitForSelector('.print-sheet', { timeout: 15000 }); return `${at} 毫秒给出重试，点了就打开`; }, (f) => (/\/ProView-.*js$/.test(f) ? 'hang' : 0));
    await one('单子那块头一回断掉', async (p) => { let n = 0; rule = (f) => (/\/ProView-.*js$/.test(f) && !n++ ? 'cut' : 0); const t = await time(p); return `${t} 毫秒，自己又取了一回`; }, () => 0);
    await one('单子那块一直断', async (p) => { await p.goto(base + hash, { waitUntil: 'commit' }); await p.getByRole('button', { name: '重试' }).waitFor({ timeout: 15000 }); rule = () => 0; await p.getByRole('button', { name: '重试' }).click(); await p.waitForSelector('.print-sheet', { timeout: 15000 }); return '说没打开、给重试，点了就打开'; }, (f) => (/\/ProView-.*js$/.test(f) ? 'cut' : 0));
    if (name === 'chromium') await one('来过一次以后断网', async (p, x) => { await time(p); for (let n = 0, was = -1; n !== was || n < 200;) { was = n; await p.waitForTimeout(1500); n = await p.evaluate(async () => { let k = 0; for (const c of await caches.keys()) k += (await (await caches.open(c)).keys()).length; return k; }); } // 等各栏目都存进本机
      await x.setOffline(true); server.closeAllConnections(); rule = () => 'cut'; const p2 = await x.newPage(); return `${await time(p2)} 毫秒`; }, () => 0, 'allow');
    await b.close();
  }
  process.exit(0);
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
