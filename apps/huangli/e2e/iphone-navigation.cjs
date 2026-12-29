// 开发服务器启动后执行 node e2e/iphone-navigation.cjs http://127.0.0.1:5173/
// Playwright WebKit 视口回归。另用 ios-sim.yml 检查原生容器和 Safari。
const { webkit } = require('playwright');
const assert = require('node:assert/strict');
const { deviceList } = require('./devices.cjs');
const base = process.argv[2] || 'http://127.0.0.1:5173/';
const sizes = ['标准', '大', '特大', '超大'];

async function run(browser, name, desc, landscape) {
  const viewport = landscape ? { width: desc.screen.height, height: desc.screen.width } : desc.viewport;
  const page = await browser.newPage({ ...desc, viewport, locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
    colorScheme: landscape ? 'dark' : 'light', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '#/today?d=2026-12-24');
    await page.waitForSelector('.leaf-yiji');
    await page.waitForSelector('.today-quick b');
    await page.evaluate(() => document.fonts.ready);
    for (const [i, size] of sizes.entries()) {
      const aa = page.locator('.app-aa');
      await aa.click();
      await page.locator('.app-seg-row').first().getByRole('button', {name: size, exact: true}).click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.activeElement === document.querySelector('.app-aa'));
      await page.waitForSelector('html[data-fs="' + i + '"]');
      const result = await page.evaluate(() => {
        const rect = sel => document.querySelector(sel)?.getBoundingClientRect();
        const chong = rect('.leaf-chong-top button');
        const hours = rect('.leaf-hours button');
        const bar = rect('.app-tabbar');
        const date = document.querySelector('.leaf-day');
        const yi = rect('.leaf-yiji .is-yi li, .leaf-yiji .is-yi .none');
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          overlap: chong && hours ? Math.max(0, chong.bottom - hours.top) : 0,
          clipped: date.scrollWidth > date.clientWidth + 1 && date.clientWidth > 0,
          available: Math.round((bar.height ? bar.top : innerHeight) - yi.bottom),
        };
      });
      console.log(name, viewport.width, size, result);
      assert.equal(result.overflow, 0);
      assert.equal(result.overlap, 0);
      assert.equal(result.clipped, false);
      if (i === 0 && !landscape) assert.ok(result.available >= 0, '标准字号宜栏第一行被遮挡');
      if (process.env.SHOTS && (i === 0 || i === 3)) await page.screenshot({ path: process.env.SHOTS + '/' + name + '-' + viewport.width + '-' + i + '.png', scale: 'css' });
    }
    const nav = page.locator(landscape ? '.app-tabs' : '.app-tabbar');
    assert.equal(await nav.locator('a:visible').count(), 5);
    for (const link of ['tuisuan', 'dianji', 'pro', 'pick', 'today']) {
      const a = nav.locator('a[href="#/' + link + '"]');
      await a.click();
      await nav.locator('a[aria-current="page"][href="#/' + link + '"]').waitFor();
      await page.waitForSelector('.app-main > :not(.alm-state)');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), link);
    }
    await page.locator('.app-acct').click();
    await page.locator('.mine-acct').click();
    await page.locator('.acct[role="dialog"]').waitFor();
    for (const key of ['Shift+Tab', 'Tab']) {
      await page.keyboard.press(key);
      assert.ok(await page.evaluate(() => document.activeElement.closest('.acct') !== null));
    }
    await page.keyboard.press('Escape');
    await page.locator('.acct').waitFor({ state: 'detached' });
    if (!landscape) {
      await page.goto(base + '#/pick?e=banjia&m=2028-02&d=2028-02-29');
      const grid = page.locator('.alm-grid');
      await grid.locator('[data-date="2028-02-29"]').waitFor();
      await page.waitForSelector('#main:focus');
      await page.route('**/api/almanac/month?m=2028-03*', route => route.abort());
      await grid.locator('[data-date="2028-02-29"]').focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.alm-cell.is-sel[data-date="2028-03-01"]');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.date), '2028-03-01');
      await page.goBack();
      const leap = grid.locator('.is-sel[data-date="2028-02-29"][tabindex="0"]');
      await page.waitForSelector('.alm-grid:not(.is-loading) .is-sel[data-date="2028-02-29"]:focus');
      await page.waitForTimeout(300); // 跨过详情自动滚动的 150ms 定时器
      assert.ok(await leap.evaluate(day => {
        const rect = day.getBoundingClientRect();
        return day === document.activeElement && rect.top >= document.querySelector('.app-head').getBoundingClientRect().bottom
          && rect.bottom <= document.querySelector('.app-tabbar').getBoundingClientRect().top;
      }), '返回后日期格应保持焦点，且不被顶栏或底栏遮挡');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.alm-cell.is-sel[data-date="2028-02-28"]');
      await page.goBack();
      await page.waitForSelector('.alm-cell.is-sel[data-date="2028-02-29"]:focus');
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
(async () => {
  const browser = await webkit.launch();
  let failed = 0;
  try {
    for (const { name, desc } of deviceList()) for (const landscape of [false, true]) {
      try { await run(browser, name, desc, landscape); }
      catch (e) { failed++; console.error(name, landscape, e); }
    }
    assert.equal(failed, 0);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
