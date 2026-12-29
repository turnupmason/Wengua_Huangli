// node e2e/pick-switch-recovery.cjs http://127.0.0.1:端口/huangli/app/ （本地官网构建和免费 API）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function exercise(engine) {
  const browser = await engine.launch();
  const errors = [];
  const open = async () => {
    const p = await browser.newPage({ serviceWorkers: 'block', timezoneId: 'Asia/Shanghai',
      locale: 'zh-CN', viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    p.setDefaultTimeout(20000);
    p.on('pageerror', e => errors.push(e.message));
    return p;
  };
  try {
    const p = await open();
    await p.goto(base.href + '#/today');
    await p.locator('.today-hours').first().waitFor();
    await p.evaluate(() => {
      const observer = new MutationObserver(() => {
        const input = document.querySelector('.alm-pick .alm-search input');
        if (input) { observer.disconnect(); input.focus(); }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await p.locator('a[href="#/pick"]:visible').last().click();
    await p.locator('.alm-cell[aria-current="date"]').waitFor();
    await p.waitForFunction(() => document.querySelector('.alm-side')?.childElementCount > 0);
    await p.waitForTimeout(250);
    assert(await p.evaluate(() => document.activeElement.matches('.alm-pick .alm-search input')));
    await p.close();
    console.log(engine.name(), '切页后保留刚获得焦点的搜索框');
    for (const hangs of [1, 2]) {
      const page = await open();
      const bodies = [];
      await page.route('**/api/almanac/teaser', route => {
        bodies.push(route.request().postData());
        if (bodies.length > hangs) return route.continue();
      });
      const month = await page.evaluate(() => {
        const date = new Date();
        return new Date(Date.UTC(date.getFullYear(), date.getMonth() + 1, 1)).toISOString().slice(0, 7);
      });
      await page.goto(base.href + '#/pick?e=banjia&m=' + month);
      await page.locator('.alm-teaser.is-waiting').first().waitFor();
      const cell = page.locator('.alm-grid .alm-cell[data-date="' + month + '-15"]');
      await cell.click();
      if (hangs === 2) {
        const retry = page.locator('.alm-wait').filter({ hasText: '预告' }).getByRole('button', { name: '重试' });
        await retry.waitFor();
        assert.equal(bodies.length, 2);
        await retry.click();
      }
      await page.locator('.alm-teaser:not(.is-waiting)').first().waitFor();
      assert.equal(await cell.getAttribute('aria-pressed'), 'true');
      assert.equal(bodies.length, hangs + 1);
      assert.equal(new Set(bodies).size, 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
      await page.close();
      console.log(engine.name(), hangs, '次预告挂起后恢复，手选日不变');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await exercise(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
