// 本地会员开发服，独立浏览器上下文，只使用虚构资料。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:5198';
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [320, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 820 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
        const errors = [];
        page.on('pageerror', (err) => { if (!/access control checks/.test(err.message)) errors.push(err.message); }); // 刷新时没取完的请求，Safari 也报一句
        await page.clock.setFixedTime(new Date('2026-12-24T02:00:00Z')); // 常看的几件，今天能办的才写等级：跟着真日期走，遇上都不合适的一天就等不到
        await page.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
        await page.goto(base);
        await page.locator('.today-quick b[data-tier]').first().waitFor();
        const edit = await page.locator('.today-often-edit').first().boundingBox();
        const more = await page.locator('.today-hero .more').boundingBox();
        assert(Math.abs(edit.y - more.y) < 2, '编辑与「查别的事」同一行');
        await page.getByRole('button', { name: /填生日，看今天对你怎样/ }).click();
        await page.getByRole('button', { name: '农历', exact: true }).first().click();
        const year = page.locator('.alm-jia-lunar input').first();
        const month = page.getByLabel('农历月', { exact: true }).first();
        const day = page.getByLabel('农历日', { exact: true }).first();
        const save = page.getByRole('button', { name: '看今天对你怎样', exact: true });
        await year.fill('2023');
        await month.selectOption('-2');
        await day.selectOption('29');
        assert(await page.getByText(/换成公历是2023年4月19日/).first().isVisible());
        const fits = await month.evaluate((sel) => {
          const style = getComputedStyle(sel);
          const ctx = document.createElement('canvas').getContext('2d');
          ctx.font = style.fontSize + ' ' + style.fontFamily;
          return sel.clientWidth >= ctx.measureText(sel.selectedOptions[0].text).width + parseFloat(style.paddingLeft) + 18;
        });
        assert(fits, '闰二月应完整显示');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '页面超宽');
        await year.fill('2024');
        await year.blur();
        assert.equal(await month.inputValue(), '0');
        assert.equal(await day.inputValue(), '0');
        assert(await save.isDisabled());
        await month.selectOption('1');
        await day.selectOption('29');
        await save.click();
        await page.reload();
        await page.getByRole('button', { name: /改我家/ }).first().click();
        await page.locator('input[name=birth]').first().waitFor({ state: 'attached' });
        assert.equal(await page.locator('input[name=birth]').first().inputValue(), '2024-03-09');
        assert.deepEqual(errors, []);
        console.log('ok', engine.name(), width, '超大字、常看、闰月换年与刷新');
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch((err) => { console.error(err); process.exitCode = 1; });
