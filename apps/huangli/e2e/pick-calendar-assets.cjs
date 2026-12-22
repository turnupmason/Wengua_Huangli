// 本地 build:site。日历导出功能不能让普通月历依赖第二轮 CSS 或原生插件。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1'].includes(base.hostname));

async function test(browser) {
  const p = await browser.newPage({ locale: 'zh-CN', viewport: { width: 320, height: 740 }, serviceWorkers: 'block' });
  try {
    const errors = [], extra = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route('**/assets/AddToCalendar-*.css', route => {
      extra.push(route.request().url());
      return route.abort();
    });
    await p.goto(base + '#/pick');
    await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    await p.locator('.alm-side .leaf-yiji').first().waitFor({ state: 'attached' });
    assert.deepEqual(extra, []);
    assert.equal(await p.evaluate(() => !!window.Capacitor), false);
    await p.goto(base + '#/pick?e=qifu');
    const btn = p.locator('.alm-src .add-cal button').first();
    await btn.waitFor({ state: 'attached' });
    await btn.evaluate(el => {
      for (let a = el.parentElement; a; a = a.parentElement) if (a.tagName === 'DETAILS') a.open = true;
    });
    await btn.waitFor();
    assert((await btn.boundingBox()).height >= 44);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    let release;
    const pause = new Promise(resolve => { release = resolve; });
    await p.route('**/assets/lunarManyue-*.js', async route => {
      await pause;
      await route.abort();
    });
    try {
      const request = p.waitForRequest('**/assets/lunarManyue-*.js');
      await Promise.all([request, btn.click()]);
      await p.locator('.alm-src .add-cal button[aria-busy=true]:disabled').first().waitFor();
    } finally {
      release();
    }
    const status = p.locator('.alm-src .add-cal [role=status]').first();
    await status.waitFor();
    assert.match(await status.textContent(), /重试/);
    assert(await btn.isEnabled());
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), '月历不等额外样式，批量日程加载失败后按钮恢复');
  } finally {
    await p.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { await test(browser); } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
