// node e2e/pick-holiday-visibility.cjs http://127.0.0.1:端口/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(engine) {
  const browser = await engine.launch();
  try {
    for (const [width, locale, region, mode] of [
      [390, 'zh-TW', 'tw', 'standard'], [390, 'zh-TW', 'tw', 'silent'],
      [390, 'zh-TW', 'tw', 'large'], [320, 'zh-CN', 'ca', 'large'],
    ]) {
      const page = await browser.newPage({ locale, isMobile: mode === 'large', hasTouch: true, serviceWorkers: 'block',
        viewport: { width, height: 800 }, timezoneId: 'Asia/Shanghai' });
      await page.addInitScript(({ r, mode }) => {
        if (mode === 'large') {
          localStorage.setItem('huangli.holiday', r);
          localStorage.setItem('huangli.fs', '超大');
        }
        if (mode === 'silent') window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      }, { r: region, mode });
      const active = '.alm-hol-btns button[aria-pressed=true]';
      const visible = async () => {
        await page.waitForFunction(selector => {
          const item = document.querySelector(selector);
          if (!item) return false;
          const box = item.getBoundingClientRect();
          const parent = item.parentElement.getBoundingClientRect();
          return box.left >= parent.left + 11 && box.right <= parent.right - 23;
        }, active, { timeout: 6000 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      };
      await page.goto(base.href + (mode === 'large' ? '#/pick?m=2027-01' : '#/pick'));
      await page.locator(active).waitFor();
      const selected = page.locator('.alm-grid .alm-cell[aria-pressed=true]');
      const initial = await selected.getAttribute('data-date');
      await page.evaluate(() => document.fonts.ready);
      await visible();
      assert.equal(await page.evaluate(() => window.scrollY), 0);
      await page.setViewportSize({ width: 900, height: 420 });
      await page.waitForFunction(() => document.documentElement.clientWidth === 900);
      await page.setViewportSize({ width, height: 800 });
      await visible();
      const buttons = page.locator('.alm-hol-btns button');
      for (const index of [0, 1, 3, 7]) {
        await buttons.nth(index).click();
        await visible();
        assert.equal(await buttons.nth(index).getAttribute('aria-pressed'), 'true');
      }
      assert.equal(await selected.getAttribute('data-date'), initial);
      await page.close();
      console.log(engine.name(), width, mode, '地区还原、横竖切换、重新选择均可见，选日不变');
    }
  } finally { await browser.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
