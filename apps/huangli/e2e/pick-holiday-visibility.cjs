// node e2e/pick-holiday-visibility.cjs http://127.0.0.1:端口/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const REGIONS = ['', 'cn', 'hk', 'tw', 'sg', 'my', 'jp', 'uk', 'us', 'ca', 'ca-on', 'ca-bc']; // 同 src/domain/holidayTables.ts
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(engine) {
  const browser = await engine.launch();
  try {
    // 第九轮修7 U1：特大、超大字时「日历标假日」折行全露出（不横滑）；标准字仍横滑，核对选中的不贴边（std-ca）
    for (const [width, locale, region, mode] of [
      [390, 'zh-TW', 'tw', 'standard'], [390, 'zh-TW', 'tw', 'silent'],
      [390, 'zh-TW', 'tw', 'large'], [320, 'zh-CN', 'ca', 'large'], [320, 'zh-CN', 'ca', 'std-ca'],
    ]) {
      const page = await browser.newPage({ locale, isMobile: mode === 'large' || mode === 'std-ca', hasTouch: true, serviceWorkers: 'block',
        viewport: { width, height: 800 }, timezoneId: region === 'tw' ? 'Asia/Taipei' : 'Asia/Shanghai' });
      await page.addInitScript(({ r, mode }) => {
        if (mode === 'large' || mode === 'std-ca') {
          localStorage.setItem('huangli.holiday', JSON.stringify(r));
          localStorage.setItem('huangli.fs', mode === 'large' ? '超大' : '标准');
        }
        if (mode === 'silent') window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      }, { r: region, mode });
      const active = '.alm-hol-btns button[aria-pressed=true]';
      const buttons = page.locator('.alm-hol-btns button');
      const visible = async (index) => {
        // 旧选项也可能仍在视野里。等本次点击对应的选项选中后再检查它的位置。
        await buttons.nth(index).and(page.locator(active)).waitFor({ timeout: 6000 });
        await page.waitForFunction(selector => {
          const item = document.querySelector(selector);
          if (!item) return false;
          const box = item.getBoundingClientRect();
          const row = item.parentElement;
          const parent = row.getBoundingClientRect();
          // 第九轮修7 U1：特大、超大字时「日历标假日」折行全露出（不横滑），选中的整块在框内即可
          if (getComputedStyle(row).flexWrap === 'wrap') return box.left >= parent.left && box.right <= parent.right;
          return box.left >= parent.left + 11 && box.right <= parent.right - 23;
        }, active, { timeout: 6000 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      };
      await page.goto(base.href + (mode === 'large' || mode === 'std-ca' ? '#/pick?m=2027-01' : '#/pick'));
      const heading = page.locator('#root .pick-hol > summary') /* 先摆的第一屏里也有一份 */;
      await heading.waitFor();
      assert.equal(await page.evaluate(() => window.scrollY), 0);
      await heading.click();
      await page.locator(active).waitFor();
      const selected = page.locator('.alm-grid .alm-cell[aria-pressed=true]');
      const initial = await selected.getAttribute('data-date');
      await page.evaluate(() => document.fonts.ready);
      const initialRegion = region === 'tw' ? 3 : REGIONS.indexOf('ca');
      await visible(initialRegion);
      await page.setViewportSize({ width: 900, height: 420 });
      await page.waitForFunction(() => document.documentElement.clientWidth === 900);
      await page.setViewportSize({ width, height: 800 });
      await visible(initialRegion);
      for (const index of [0, 1, 3, 7]) {
        await page.waitForTimeout(400); // 同一处连点两下的不算（Feel.tsx）
        await buttons.nth(index).click();
        await visible(index);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('huangli.holiday'))), REGIONS[index]);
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
