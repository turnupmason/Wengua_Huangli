// 本地发布包或官网，使用临时上下文。检查字体请求和快速、正式月历的焦点交接。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1', 'wengualabs.com'].includes(base.hostname));

async function check(browser, width, mode) {
  const p = await browser.newPage({ locale: width === 320 ? 'zh-TW' : 'zh-CN',
    timezoneId: 'Asia/Tokyo', serviceWorkers: 'block', viewport: { width, height: 750 } });
  const errors = [], fonts = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    p.on('pageerror', err => errors.push(err.message));
    p.on('request', r => {
      if (/\/(?:ui-\d+-[^/]+\.woff2|serif-[^/]+\.css)$/.test(r.url())) fonts.push(r.url().split('/').pop());
    });
    await p.addInitScript(mode => {
      localStorage.setItem('huangli.fs', '超大');
      Object.defineProperty(navigator, 'connection', { configurable: true, value: {
        saveData: mode === 'save', downlink: mode === 'slow' ? 1.2 : 10, effectiveType: '4g'
      } });
    }, mode);
    await p.route('**/assets/react-*.js', async r => { await gate; await r.continue().catch(() => {}); });
    await p.goto(base + '#/pick?m=2027-01&d=2027-01-15', { waitUntil: 'commit' });
    const quick = p.locator('.boot-month [data-day="2027-01-15"]');
    await quick.press('ArrowLeft');
    assert.equal(await p.evaluate(() => document.activeElement.dataset.day), '2027-01-14');
    release();
    const grid = p.locator('.alm-grid');
    const selected = grid.locator('[aria-pressed="true"]');
    await grid.locator('[data-date="2027-01-14"]:focus').waitFor();
    const tabDay = grid.locator('[tabindex="0"][data-date]');
    assert.equal(await tabDay.getAttribute('data-date'), '2027-01-14');
    await p.keyboard.press('Shift+ArrowRight');
    assert.equal(await p.evaluate(() => document.activeElement.dataset.date), '2027-01-14');
    assert.equal(await selected.getAttribute('data-date'), '2027-01-15');
    await p.keyboard.press('Tab');
    assert.equal(await grid.locator(':focus').count(), 0);
    await selected.press('ArrowRight');
    assert.equal(await tabDay.getAttribute('data-date'), '2027-01-16');
    await p.keyboard.press('Shift+Tab');
    assert.equal(await grid.locator(':focus').count(), 0);
    await selected.press('ArrowDown');
    await p.keyboard.press('Enter');
    await grid.locator('[data-date="2027-01-22"][aria-pressed=true]').waitFor();
    await p.locator('.alm-side .leaf-yiji').waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    if (mode === 'normal') assert(fonts.length > 0);
    else assert.deepEqual(fonts, []);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, mode, '方向键、Tab、保留选日、切日与字体通过', fonts.length);
  } finally { release(); await p.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width, mode] of [[320, 'save'], [390, 'slow'], [1280, 'normal']]) await check(browser, width, mode);
    } finally { await browser.close(); }
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
