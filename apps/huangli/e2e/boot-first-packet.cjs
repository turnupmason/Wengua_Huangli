// 入口的首个数据包还没有 body。React 或主模块提前失败时，重试不应等到八秒兜底。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { readFileSync } = require('node:fs');
const source = new URL(process.argv[2]);
if (!['127.0.0.1','localhost'].includes(source.hostname)) throw Error('仅供本机测试');
const html = readFileSync('dist/index.html', 'utf8');
const split = html.indexOf('<meta name="viewport"');
const first = html.slice(0, split);
assert(split > 0 && split < 512);
assert.equal(first.match(/fetchpriority="high"/g)?.length, 2);
assert.equal(readFileSync('dist/_headers', 'utf8').match(/fetchpriority=high/g)?.length, 4);

async function check(engine) {
  const b = await engine.launch();
  try {
    for (const asset of ['react','index','style']) {
      let stream = true, failed = false, retrying = false;
      const server = createServer(async (req, res) => {
        const u = new URL(req.url, source);
        if (u.origin !== source.origin) return res.writeHead(400).end();
        if (u.pathname === source.pathname) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          if (stream) {
            stream = false;
            res.write(first);
            await new Promise(r => setTimeout(r, 750));
            return res.end(html.slice(split));
          }
          return res.end(html);
        }
        if (!retrying && (asset === 'style' ? /\/index-.*\.css$/.test(u.pathname)
          : u.pathname.includes('/' + asset + '-') && u.pathname.endsWith('.js'))) {
          failed = true;
          return res.writeHead(503).end();
        }
        try {
          const r = await fetch(u);
          res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'text/plain' });
          res.end(Buffer.from(await r.arrayBuffer()));
        } catch { res.writeHead(502).end(); }
      });
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const p = await b.newPage({ locale: 'zh-TW', serviceWorkers: 'block', viewport: { width: 320, height: 568 } });
      try {
        const url = 'http://127.0.0.1:' + server.address().port + source.pathname + '#/pick?e=banjia&m=2027-01&d=2027-01-15';
        await p.addInitScript(() => {
          const observer = new MutationObserver(() => {
            if (!document.querySelector('.boot-main p[role=status] button')) return;
            window.retryShownAt = Math.round(performance.now());
            observer.disconnect();
          });
          observer.observe(document, { childList: true, subtree: true });
        });
        await p.goto(url, { waitUntil: 'commit' });
        const retry = p.locator('.boot-main').getByRole('button', { name: '重試', exact: true });
        await retry.waitFor({ timeout: 5000 });
        assert(failed, '故障请求没有到达测试服务器');
        const shown = await p.evaluate(() => window.retryShownAt);
        assert(shown < 5000, '重试出现太慢 ' + shown);
        // 首包迟到时快速月历也有一个选日状态区。只检查承载重试按钮的错误提示。
        if (asset === 'style') assert.match(await p.locator('.boot-main p[role=status]').filter({ has: p.getByRole('button', { name: '重試', exact: true }) }).innerText(), /樣式載入失敗/);
        assert.equal(await p.locator('.app-head').count(), 0);
        assert((await retry.boundingBox()).height >= 44);
        retrying = true;
        await retry.press('Enter');
        await p.locator('.alm-cell[data-date="2027-01-15"][aria-pressed="true"]').waitFor();
        assert(p.url().includes('e=banjia'));
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
        console.log(engine.name(), asset, shown + 'ms', '失败立即提示，键盘重试保留搬家和日期');
      } finally { await p.close(); server.close(); server.closeAllConnections(); }
    }
  } finally { await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
