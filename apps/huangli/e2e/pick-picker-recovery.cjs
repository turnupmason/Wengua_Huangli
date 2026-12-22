// 生产构建下检查选日事项栏的断点、键盘选择和搜索恢复。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1', 'wengualabs.com'].includes(base.hostname)) throw Error('仅限黄历');

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 820 }, locale: width === 320 ? 'zh-TW' : 'zh-CN',
    timezoneId: 'Asia/Tokyo', serviceWorkers: 'block', reducedMotion: 'reduce' });
  let fail = true;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/assets/eventSearch-*.js', r => fail ? r.abort() : r.continue());
  try {
    await page.goto(base.href + '#/pick', { waitUntil: 'domcontentloaded' });
    const events = page.locator('.alm-events').first();
    const more = events.locator('.alm-events-more');
    const items = events.locator('button[title]');
    const selected = page.locator('.alm-cell[aria-pressed=true]');
    const original = await selected.getAttribute('data-date');
    await more.waitFor();
    assert.equal(await items.count(), 6);
    await page.setViewportSize({ width: 900, height: 430 });
    await more.waitFor({ state: 'detached' });
    const total = await items.count();
    assert(total > 7);
    const seventh = await items.nth(6).textContent();
    await page.setViewportSize({ width, height: 820 });
    await more.waitFor();
    assert.equal(await items.count(), 6);
    await more.focus();
    await page.keyboard.press('Enter');
    await items.nth(6).waitFor();
    assert.equal(await items.count(), total);
    assert.equal(await page.locator(':focus').textContent(), seventh);
    assert.equal(await selected.getAttribute('data-date'), original);
    const input = page.locator('.alm-search input').first();
    await input.fill('领证');
    const retry = page.locator('.alm-why-note[role=alert] button');
    await retry.waitFor();
    assert.equal(await input.inputValue(), '领证');
    fail = false;
    await retry.click();
    await page.locator('.alm-found .alm-hit button').first().waitFor();
    assert(await input.evaluate(n => document.activeElement === n));
    assert.equal(await input.inputValue(), '领证');
    await page.locator('.alm-search button').first().click();
    assert.equal(await input.inputValue(), '');
    assert.equal(await items.count(), total);
    assert.equal(await selected.getAttribute('data-date'), original);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, '旋转、更多焦点、网络失败、重试及清空后选日保留');
  } finally { await page.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { for (const width of [320, 390]) await check(browser, width); }
    finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
