// 同一页连续选日，回归两位数字、单日数字和负外边距。用法与 iphone-navigation.cjs 相同。
const { webkit, devices } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:5173/';
(async () => {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({ ...devices['iPhone 17 Pro'], timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    await page.goto(base + '#/today?d=2026-12-01');
    await page.waitForSelector('.leaf-day');
    await page.evaluate(() => document.fonts.ready);
    for (let i = 1; i <= 31; i++) {
      const d = '2026-12-' + String(i).padStart(2, '0');
      await page.locator('.today-date input').fill(d);
      await page.waitForFunction(n => Number(document.querySelector('.leaf-day')?.textContent) === n, i);
      await page.waitForSelector('.leaf-hours > button');
      await page.waitForSelector('.leaf-yiji');
      const result = await page.evaluate(() => {
        const rect = sel => document.querySelector(sel).getBoundingClientRect();
        const num = rect('.leaf-day');
        const card = rect('.leaf');
        const birth = rect('.leaf-chong-top button');
        const clock = rect('.leaf-hours > button');
        const text = document.createRange();
        text.selectNodeContents(document.querySelector('.leaf-day'));
        const ink = text.getBoundingClientRect();
        return {
          left: Math.min(num.left, ink.left) - card.left,
          right: rect('.leaf-week').left - Math.max(num.right, ink.right),
          gap: clock.top - birth.bottom,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      console.log(d, JSON.stringify(result));
      assert.ok(result.left >= 0 && result.right >= 0 && result.gap >= 4 && result.overflow === 0, d);
    }
    await page.goto(base + '#/pro?mode=family');
    await page.waitForSelector('input[name="edition"]');
    assert.ok(await page.locator('input[name="edition"]').nth(1).isChecked());
    console.log('family link OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
