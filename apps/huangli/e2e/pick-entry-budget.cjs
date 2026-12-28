// node e2e/pick-entry-budget.cjs http://127.0.0.1:54109/huangli/
// 本地静态服务器需提供介绍页和官网构建。逐个新建浏览器上下文，不复用 http 缓存。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1'].includes(url.hostname));

async function run(browser, engine, mode) {
  const normal = mode === 'desktop', fan = mode === 'slow';
  const width = normal ? 1280 : fan ? 320 : 375;
  const p = await browser.newPage({
    locale: fan ? 'zh-TW' : 'zh-CN', viewport: { width, height: 800 },
    colorScheme: fan ? 'dark' : 'light', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block',
  });
  const errors = [], fonts = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (r.resourceType() === 'font' && !r.url().includes('/dot-') /* 只有「•」一个字，不到 1 KB */) fonts.push(r.url()); });
  await p.addInitScript(mode => {
    Object.defineProperty(navigator, 'connection', { value: {
      effectiveType: mode === 'slow' ? '2g' : '4g', saveData: mode === 'save',
    }, configurable: true });
    if (mode === 'slow') localStorage.setItem('huangli.fs', '超大');
  }, mode);
  await p.goto(url.href + (fan ? '?lang=zh-Hant' : ''));
  await p.waitForLoadState('load');
  await p.evaluate(() => document.fonts.ready.then(() => undefined));
  const intro = await p.evaluate(() => {
    const body = document.body.innerText;
    const tails = document.querySelectorAll('span.kt').length;
    window.squeezeUndo(); window.keepWordsUndo(); window.keepTailUndo(); // 次序同页面切繁简
    window.keepTail(); window.keepWords(); window.squeeze();
    return { same: body === document.body.innerText, tails, after: document.querySelectorAll('span.kt').length,
      nested: !!document.querySelector('span.kt span.kt'), width: document.documentElement.scrollWidth };
  });
  assert(intro.tails && Math.abs(intro.tails - intro.after) <= 1 /* 预告刚好在这时换字，会差一处 */ && intro.same && !intro.nested, JSON.stringify(intro));
  assert.equal(intro.width, width);
  const button = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
  const rules = p.locator('script[type=speculationrules]');
  assert.equal(await rules.count(), 0);
  await button.hover();
  await p.waitForTimeout(380);
  await p.mouse.move(1, 1);
  await button.hover();
  await p.waitForTimeout(360);
  const eligible = normal && await p.evaluate(() => !!HTMLScriptElement.supports?.('speculationrules') &&
    matchMedia('(hover: hover) and (pointer: fine)').matches && document.createElement('link').relList.supports('prefetch'));
  assert.equal(await rules.count(), Number(eligible));
  if (eligible) assert.deepEqual(JSON.parse(await rules.textContent()), { prefetch: [{ source: 'list', urls: ['/huangli/app/#/pick'] }] });
  if (!normal) {
    assert.deepEqual(fonts, []);
    assert.equal(await p.locator('head link[href*="/app/assets/"]').count(), 0);
  }
  await button.click();
  await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
  const folds = p.locator('.alm-side .leaf-foot-why, .alm-side .leaf-foot-more').filter({ has: p.locator('summary', { hasText: /什么意思|什麼意思|原话|原話|九星/ }) });
  await folds.nth(2).waitFor({ state: 'attached' });
  assert.equal(await folds.count(), 3);
  for (const fold of await folds.all()) {
    const content = fold.locator(':scope > small, :scope > dl');
    assert.equal(await content.count(), 0);
    const summary = fold.locator('summary');
    await summary.focus();
    await p.keyboard.press('Enter');
    await content.waitFor({ state: 'visible' });
    assert((await content.innerText()).trim().length > 3);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    await p.keyboard.press('Space');
    await content.waitFor({ state: 'detached' });
    await summary.click();
    await content.waitFor({ state: 'visible' });
    await summary.click();
    await content.waitFor({ state: 'detached' });
  }
  assert.deepEqual(errors, []);
  console.log(engine.name(), mode, width, intro.tails, '段尾，3 个折叠区键盘和点击通过');
  await p.close();
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try { for (const mode of ['save', 'slow', 'desktop']) await run(b, engine, mode); }
    finally { await b.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
