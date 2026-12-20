// node e2e/pick-intent.cjs http://127.0.0.1:53257/huangli/ （生产构建，静态资源须允许缓存）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('仅供本地测试');
async function check(engine, browser, mode) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 780 }, locale: 'zh-CN', serviceWorkers: 'block' });
  const errors = [], paths = [];
  p.on('request', r => paths.push(new URL(r.url()).pathname));
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(mode => {
    Object.defineProperty(navigator, 'connection', { value: { effectiveType: mode === 'slow' ? '3g' : '4g', saveData: mode === 'save' } });
  }, mode);
  await p.goto(url.href);
  const link = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
  const files = () => paths.filter(x => /\/assets\/(index|react|PickView)-/.test(x));
  assert.equal(files().length, 0);
  if (mode === 'touch') await link.dispatchEvent('pointerover', { pointerType: 'touch' });
  else if (mode === 'keyboard') {
    await p.keyboard.press('Tab');
    await link.focus();
  } else {
    await link.hover();
    if (mode === 'leave') await p.mouse.move(1, 1);
  }
  await p.waitForTimeout(500);
  const supports = await p.evaluate(() => document.createElement('link').relList.supports('prefetch'));
  const expected = supports && ['keyboard', 'mouse'].includes(mode) ? 4 : 0;
  assert.equal(files().length, expected, engine + mode);
  assert.equal(new Set(files()).size, expected);
  assert(!paths.some(x => /\/(api|daily)\/|DayDetail-|lunarManyue-/.test(x)));
  if (['keyboard', 'mouse'].includes(mode)) {
    await p.mouse.move(1, 1);
    await link.hover();
    await p.waitForTimeout(250);
    assert.equal(files().length, expected);
    await link.click();
    await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    await p.locator('.alm-basis .today-share button:enabled').first().waitFor();
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 1280);
  }
  assert.deepEqual(errors, []);
  console.log(engine, mode, expected);
  await p.close();
}
(async () => {
  for (const e of [chromium, webkit]) {
    const b = await e.launch();
    try { for (const mode of ['mouse','keyboard','leave','touch','save','slow']) await check(e.name(), b, mode); }
    finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
