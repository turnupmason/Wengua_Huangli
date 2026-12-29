// node e2e/entry-stream.cjs http://127.0.0.1:端口/huangli/app/
// 分段发送正式入口。即使只收到文档开头，浏览器也能先取主脚本，且恢复后不重下。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { once } = require('node:events');
const base = new URL(process.argv[2]);
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const html = readFileSync('dist/index.html', 'utf8');
const main = /<script type="module" crossorigin src="([^"]+)"/.exec(html)[1];
const link = readFileSync('dist/_headers', 'utf8').match(/^\s*Link: (.+)$/m)[1].trim();
const paths = [...link.matchAll(/<([^>]+)>/g)].map(m => m[1]);
const react = html.match(/href="([^"]*\/react-[^"]+\.js)"/)[1];
assert(html.indexOf(main) < html.indexOf(react));
assert.deepEqual(paths, [react, main, html.match(/href="([^"]*\/index-[^"]+\.css)"/)[1]]);
const split = html.indexOf('<meta name="viewport"');
assert(split > 0 && split < 512 && html.indexOf(main) < split);
const root = base.pathname;
const pick = './assets/' + /"(PickView-[\w-]+\.js)"/.exec(html)[1];
// 清单在首段 16 KiB 以内（vite.config.ts pageHint）
const pageSplit = html.indexOf('</script>', html.indexOf(pick.slice(9))) + '</script>'.length;
assert(pageSplit > split && pageSplit < 16 * 1024 && pageSplit < html.indexOf('__huangliInitialMonths'));
async function run(engine, hints, withPage = false) {
  const cut = withPage ? pageSplit : split;
  let release, firstRequest;
  const blocked = new Promise(resolve => { release = resolve; });
  const requested = new Promise(resolve => { firstRequest = resolve; });
  const counts = new Map([...paths, pick].map(file => [new URL(file, base).href, 0]));
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, base);
    if (u.origin !== base.origin) return res.writeHead(400).end();
    if (u.pathname === root) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...(hints && { Link: link }) });
      res.write(html.slice(0, cut));
      await blocked;
      return res.end(html.slice(cut));
    }
    if (counts.has(u.href)) counts.set(u.href, counts.get(u.href) + 1);
    if (u.href === new URL(withPage ? pick : main, base).href) firstRequest();
    try {
      const reply = await fetch(u);
      res.writeHead(reply.status, { 'Content-Type': reply.headers.get('content-type') || 'text/plain' });
      res.end(Buffer.from(await reply.arrayBuffer()));
    } catch { res.writeHead(502).end(); }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({ serviceWorkers: 'block', locale: 'zh-CN' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://127.0.0.1:' + server.address().port + root + '#/pick', { waitUntil: 'commit' });
    let timer;
    try {
      await Promise.race([requested, new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('首段 HTML 未触发 ' + (withPage ? pick : main))), 6000);
      })]);
    } finally { clearTimeout(timer); release(); }
    await p.locator('.alm-share-card .today-share button:enabled').first().waitFor();
    for (const [url, n] of counts) assert.equal(n, 1, url);
    assert.deepEqual(errors, []);
    console.log(engine.name(), hints ? '有 Link' : '无 Link', withPage ? '月历数据到达前启动选日脚本' : '首段启动，主脚本、React、选日与样式各一次');
  } finally { release(); await browser.close(); server.close(); server.closeAllConnections(); }
}
(async () => {
  for (const engine of [chromium, webkit]) for (const hints of [true, false]) {
    await run(engine, hints);
    await run(engine, hints, true);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
