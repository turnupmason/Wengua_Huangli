// 用本地 build:site 验证按需加载、持续挂起、迟到响应和主动重试。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('只用本地服务器');
const month = base + '#/pick?e=banjia&m=2027-01';
const day = month + '&d=2027-01-15';
const cell = d => '.alm-grid .alm-cell[data-date="2027-01-' + d + '"]';
const detail = /\/DayDetail-[\w-]+\.js$/;
const pick = /\/PickView-[\w-]+\.js$/;
const options = { viewport: { width: 360, height: 800 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block' };

async function check(engine) {
  const b = await engine.launch();
  const errors = [];
  const page = async () => {
    const p = await b.newPage(options);
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(26000);
    return p;
  };
  try {
    const p = await page();
    let requests = 0;
    p.on('request', r => { if (detail.test(r.url())) requests++; });
    await p.goto(month);
    await p.locator(cell(15)).waitFor();
    assert.equal(requests, 0, '普通首屏不需要日期详情');
    await p.locator(cell(15)).click();
    await p.locator('.alm-side .alm-basis').waitFor();
    assert.equal(requests, 1);
    await p.locator(cell(16)).click();
    await p.locator(cell(16) + '[aria-pressed=true]').waitFor();
    assert.equal(requests, 1);
    await p.close();
    console.log(engine.name(), '月历按需加载，连续点日只取一次详情');

    for (const retry of [false, true]) {
      const q = await page();
      let release;
      const hold = new Promise(done => { release = done; });
      const pattern = retry ? pick : detail;
      let held = false;
      await q.route(pattern, async route => {
        if (!held) {
          held = true;
          await hold;
        }
        await route.continue().catch(() => {});
      });
      await q.goto(day, { waitUntil: 'commit' });
      if (!retry) {
        await q.locator(cell(15) + '[aria-pressed=true]').waitFor();
        assert(await q.locator('link[rel=modulepreload][href*="DayDetail-"]').count());
        await q.locator(cell(16)).click();
      }
      const button = q.getByRole('button', { name: '刷新重试' });
      await button.waitFor();
      assert(held);
      assert.equal(await q.evaluate(() => document.documentElement.scrollWidth), 360);
      if (retry) {
        await Promise.all([q.waitForNavigation({ waitUntil: 'commit' }), button.click({ noWaitAfter: true })]);
      }
      release();
      await q.locator('.alm-side .alm-basis').waitFor();
      await q.locator(cell(retry ? 15 : 16) + '[aria-pressed=true]').waitFor();
      assert.equal(await button.count(), 0);
      assert(q.url().includes('e=banjia'));
      assert(q.url().includes('d=2027-01-' + (retry ? 15 : 16)));
      console.log(engine.name(), retry ? '选日分包挂起，刷新保留事项和日期' : '详情挂起仍可换日，迟到响应展示新选择');
      await q.close();
    }
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })().catch(e => { console.error(e); process.exitCode = 1; });
