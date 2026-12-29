// node e2e/pick-intent.cjs http://127.0.0.1:53257/huangli/ （生产构建，静态资源须允许缓存）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('仅供本地测试');
async function check(engine, browser, mode) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 780 }, locale: 'zh-CN', serviceWorkers: 'block' });
  const errors = [], paths = [];
  const previews = [];
  p.on('request', r => {
    const u = new URL(r.url());
    // 新版介绍页有自己的搬家预告，只有这个公共请求可在用户进入应用前发生。
    if (u.origin === url.origin && u.pathname === '/huangli/app/api/almanac/teaser' && u.searchParams.get('e') === 'banjia') {
      previews.push(u.href);
    } else paths.push(u.pathname);
  });
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(mode => {
    Object.defineProperty(navigator, 'connection', { value: { effectiveType: mode === 'slow' ? '3g' : '4g', saveData: mode === 'save' } });
  }, mode);
  await p.goto(url.href);
  const link = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
  const files = () => paths.filter(x => /\/assets\/(index|react|PickView|AlmanacLeaf)-/.test(x));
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
  const [prefetch, preload] = await p.evaluate(() => {
    const rel = document.createElement('link').relList;
    return [rel.supports('prefetch'), rel.supports('preload')];
  });
  const expected = (prefetch || preload) && ['keyboard', 'mouse'].includes(mode) ? 5 : 0;
  assert.equal(files().length, expected, engine + mode);
  assert.equal(new Set(files()).size, expected);
  assert(previews.length <= 4 && new Set(previews).size === previews.length);
  if (['save', 'slow'].includes(mode)) assert.equal(previews.length, 0);
  assert(!paths.some(x => /\/(api|daily)\/|DayDetail-|lunarManyue-/.test(x)));
  if (['keyboard', 'mouse'].includes(mode)) {
    await p.mouse.move(1, 1);
    await link.hover();
    await p.waitForTimeout(250);
    assert.equal(files().length, expected);
    if (mode === 'keyboard') await p.keyboard.press('Enter');
    else await link.click();
    await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    await p.locator('.alm-share-card .today-share button:enabled').first().waitFor();
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 1280);
    if (!prefetch && preload) {
      // 从源页面预载的四个资源应命中 HTTP 缓存，页面不能再传一遍。
      const reused = await p.evaluate(names => performance.getEntriesByType('resource')
        .filter(r => names.includes(new URL(r.name).pathname) && r.transferSize === 0)
        .map(r => new URL(r.name).pathname), files().slice(0, expected));
      assert.equal(new Set(reused).size, expected, engine + mode + ' 跨页复用');
    }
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
