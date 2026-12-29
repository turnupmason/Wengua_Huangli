// 正式站构建 + 本地 API。暂扣主脚本，直接核对请求顺序与预载失败提示。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const sdkFile = readdirSync('dist/assets').find(x => x.endsWith('.js') && readFileSync('dist/assets/' + x, 'utf8').includes('_recoverAndRefresh')); // 登录用的那一包
assert(sdkFile);
const sdk = { test: x => x.endsWith('/' + sdkFile) };
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(b, dated) {
  const ctx = await b.newContext({ serviceWorkers: 'block', locale: 'zh-CN' });
  const p = await ctx.newPage();
  const requests = [];
  p.on('request', r => requests.push(new URL(r.url()).pathname));
  await ctx.route('https://**', r => r.abort());
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await p.route('**/assets/index-*.js', async r => { await held; await r.continue(); });
  try {
    const main = p.waitForRequest('**/assets/index-*.js');
    await p.goto(base.href + '#/pick' + (dated ? '?d=2027-01-12' : ''), { waitUntil: 'commit' });
    await main;
    await p.waitForFunction(() => document.readyState !== 'loading' && document.querySelector('.boot-main'));
    const hint = p.locator('link[data-page-hint][href*="DayDetail-"]');
    assert.equal(await hint.count(), dated ? 1 : 0);
    if (dated) assert.equal(await hint.evaluate(el => el.fetchPriority), 'low');
    await p.locator('link[data-page-hint]').first().evaluate(el => el.dispatchEvent(new Event('error')));
    assert.equal(await p.locator('.boot-main p[role=status] button').count(), 0);
    if (dated) {
      await p.locator('link[rel=modulepreload]:not([data-page-hint])').first().evaluate(el => el.dispatchEvent(new Event('error')));
      assert.equal(await p.locator('.boot-main p[role=status] button').count(), 1);
    } else {
      assert(!requests.some(x => /\/DayDetail-[\w-]+\.js/.test(x)));
    }
    release();
    await p.locator('.alm-side .alm-share-card .today-share button:enabled').first().waitFor();
    assert.equal(requests.filter(x => /\/DayDetail-[\w-]+\.js/.test(x)).length, dated ? 1 : 0);
    if (!dated) {
      await p.waitForLoadState('load');
      // 访客权益由挂载后的 effect 请求，WebKit 的 load 有时会先到。
      if (!requests.some(path => path.endsWith('/entitlement'))) {
        await p.waitForRequest(r => new URL(r.url()).pathname.endsWith('/entitlement'), { timeout: 5000 });
      }
      assert(requests.some(x => x.endsWith('/entitlement')));
      assert(!requests.some(x => sdk.test(x)));
      const other = await ctx.newPage();
      await other.goto(base.origin + '/huangli/app/icon.svg');
      const wake = p.waitForRequest(r => sdk.test(r.url()));
      await other.evaluate(() => localStorage.setItem('wengua.auth.v1', 'null'));
      await wake;
    }
    console.log(b.browserType().name(), dated ? '指定日期并行加载，关键资源失败可重试' : '主脚本优先，访客权益核对，跨标签唤醒');
  } finally { release(); await ctx.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try { for (const dated of [false, true]) await check(b, dated); }
    finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
