// 生产构建冷启动与分包失败恢复。指向本地托管的官网构建，带 API。例 node e2e/startup.cjs http://127.0.0.1:52818/huangli/app/
// 使用独立浏览器上下文，不依赖登录。只给资源大小和行为设限，机器负载不同不比较绝对秒数。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const date = '2027-01-05';
const options = { viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block' };
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage(options);
    const requests = [];
    const errors = [];
    p.on('request', r => requests.push(new URL(r.url())));
    p.on('pageerror', e => errors.push(e.message));
    let release;
    const delay = new Promise(ok => { release = ok; });
    await p.route(/\/api\/almanac\/day\?|\/daily\/[^/]+\/[^/]+\.json$/, async route => {
      const url = new URL(route.request().url());
      if (url.searchParams.get('d') === date || url.pathname.endsWith('/' + date + '.json')) await delay;
      await route.continue();
    });
    await p.goto(base + '#/today?d=' + date, { waitUntil: 'domcontentloaded' });
    await p.locator('.app-head').waitFor();
    await p.waitForTimeout(850);
    const early = requests.filter(u => /\/almanac\/(day|ziliao)$|\/daily\//.test(u.pathname));
    assert.ok(early.length > 0);
    assert.ok(early.every(u => u.searchParams.get('d') === date || u.pathname.endsWith('/' + date + '.json')), '首屏未就绪时不抢取别的日期');
    assert.ok(!requests.some(u => /\/(PickView|ProHome|ProView|DianjiView|DianjiBook|ToolPage|shareImage|Purchases|serif)-/.test(u.pathname)), '其他栏目和大字库未阻塞首屏');
    release();
    await p.locator('.leaf-yiji').waitFor();
    await p.locator('.leaf-hours button').first().waitFor();
    await p.locator('.today-quick b').first().waitFor();
    await p.waitForFunction(() => performance.getEntriesByType('resource').some(r => /\/day\?d=2027-01-06/.test(r.name)));
    const sizes = await p.evaluate(() => {
      const entries = performance.getEntriesByType('resource');
      const get = sel => {
        const el = document.querySelector(sel);
        return entries.find(r => r.name === (el.src || el.href))?.decodedBodySize;
      };
      return [get('script[type=module][src]'), get('link[rel=stylesheet][href*="assets/index-"]')];
    });
    assert.ok(sizes[0] > 0 && sizes[0] < 512 * 1024, '入口 JS 限制 512 KiB');
    assert.ok(sizes[1] > 0 && sizes[1] < 200 * 1024, '入口 CSS 限制 200 KiB');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    await p.locator('a[href="#/pick"]:visible').first().click();
    await p.locator('.alm-grid .alm-cell').first().waitFor();
    await p.goBack();
    await p.locator('.leaf-yiji').waitFor();
    await p.getByRole('button', { name: '分享图片', exact: true }).first().click();
    const preview = p.locator('.share-preview img').first();
    await preview.waitFor();
    await preview.evaluate(img => img.decode());
    assert.ok(await preview.evaluate(img => img.naturalWidth > 0 && img.naturalHeight > 0));
    await p.locator('.share-preview').getByRole('button', { name: '关闭' }).click();
    await p.locator('.share-preview').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    await p.close();
    console.log('首屏资源预算、慢网顺序、预取、进选日子、返回和今日分享图通过', sizes);
    const q = await browser.newPage(options);
    // 预载失效时浏览器可能自动重新请求。持续断开至提示出现，再模拟网络恢复。
    let down = true;
    await q.route('**/assets/PickView-*.js', route => down ? route.abort('failed') : route.continue());
    await q.goto(base + '#/pick?e=banjia&m=2026-12&d=2026-12-24');
    const retry = q.locator('.alm-state[role=alert]').getByRole('button', { name: '重试' });
    await retry.waitFor();
    down = false;
    await retry.click();
    await q.locator('.alm-grid [data-date="2026-12-24"]').first().waitFor();
    assert.ok(q.url().includes('d=2026-12-24'));
    console.log('分包连续失败可重试，深链接日期保留');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
