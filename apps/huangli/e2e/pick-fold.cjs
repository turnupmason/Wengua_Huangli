// 官网构建，连接本地 API。node e2e/pick-fold.cjs http://127.0.0.1:53083/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 844 ? 390 : 780 }, timezoneId: 'Asia/Shanghai',
    serviceWorkers: 'block', locale: 'zh-CN', reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const fail = width === 844;
  await page.route('**/assets/eventSearch-*.js', async route => {
    await hold;
    await (fail ? route.abort() : route.continue());
  });
  await page.goto(base + '#/pick?e=banjia&m=2027-01');
  const trigger = page.locator('.alm-picked button');
  const input = page.locator('.alm-pick .alm-search input');
  const collapsed = async () => {
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('.alm-pick :is(.alm-search,.alm-found,.alm-groups,.alm-events)').count(), 0);
    assert.equal(await page.locator('.alm-pick .alm-why-note[role]').count(), 0);
  };
  await page.locator('.alm-cell[data-date="2027-01-15"]').waitFor();
  await collapsed();
  await trigger.click();
  await input.fill('约会');
  await page.getByText('正在查找事项…').waitFor();
  await input.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
  await input.press('Escape');
  await collapsed();
  assert(await trigger.evaluate(el => el === document.activeElement));
  const settled = page.waitForEvent(fail ? 'requestfailed' : 'requestfinished', r => r.url().includes('/eventSearch-'));
  release();
  await settled;
  await collapsed();
  await trigger.press('Enter');
  assert.equal(await input.inputValue(), '约会');
  if (fail) {
    await page.getByText(/搜索暂时不可用/).waitFor();
    await page.locator('.alm-pick-done').click();
    await collapsed();
    assert(await trigger.evaluate(el => el === document.activeElement));
    await trigger.click();
    await page.locator('.alm-search button').first().click();
    await page.locator('.alm-groups button').last().click();
    await page.locator('.alm-pick-done').click();
    await trigger.click();
    assert.equal(await page.locator('.alm-groups button').last().getAttribute('aria-pressed'), 'true');
  } else {
    await page.locator('.alm-found a[href="#/today"]').waitFor();
    await page.locator('.alm-hit button').first().press('Enter');
    await page.waitForFunction(() => location.hash.includes('e=chuxing') && document.activeElement.matches('.alm-picked button'));
    await collapsed();
    await page.goBack();
    await page.waitForFunction(() => location.hash.includes('e=banjia'));
    await collapsed();
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(browser.browserType().name(), width, fail ? '失败后收起、分组' : '搜索词、键盘选择、历史', '通过');
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [320, 844, 1280]) await check(browser, width);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
