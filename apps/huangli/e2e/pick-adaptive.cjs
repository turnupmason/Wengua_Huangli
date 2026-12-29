// node e2e/pick-adaptive.cjs http://127.0.0.1:53245/huangli/app/ （本地生产构建）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, mode) {
  const p = await browser.newPage({ serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Tokyo',
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const paths = [], errors = [];
  p.on('request', r => paths.push(new URL(r.url()).pathname));
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(mode => {
    const net = { effectiveType: 'slow-2g', saveData: false };
    Object.defineProperty(navigator, 'connection', { configurable: true, value: net });
    if (mode === 'background') {
      net.effectiveType = '4g';
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.inBackground });
      window.inBackground = true;
    }
    const get = performance.getEntriesByName.bind(performance);
    // 保留真实文件下载，只替换网络指标以逐项验证不应预取的分支。
    performance.getEntriesByName = (name, type) => {
      if (!/\/index-[\w-]+\.js$/.test(name) || mode === 'real') return get(name, type);
      return mode === 'missing' ? [] : [{
        transferSize: mode === 'cached' ? 0 : 144000,
        duration: mode === 'slow' ? 2600 : 120,
        responseEnd: performance.now() - (mode === 'stale' ? 8000 : 30),
      }];
    };
    if (mode === 'highRTT') net.rtt = 800;
    if (mode === 'limited') net.downlink = 0.12;
    if (mode === 'cancel') {
      const mo = new MutationObserver(() => {
        if (!document.querySelector('.today-hours')) return;
        mo.disconnect();
        setTimeout(() => { net.saveData = true; }, 80);
      });
      mo.observe(document, { subtree: true, childList: true });
    }
  }, mode);
  await p.goto(base + '#/today');
  await p.locator('.today-hours').first().waitFor();
  if (mode === 'leave') {
    await p.evaluate(() => { location.hash = '#/tuisuan'; });
    await p.locator('a[href="#/tuisuan"][aria-current="page"]:visible').first().waitFor();
  }
  await p.waitForTimeout(1250);
  const count = () => paths.filter(x => /\/PickView-[\w-]+\.js/.test(x)).length;
  if (mode === 'background') {
    assert.equal(count(), 0, '后台打开不应预取');
    await p.evaluate(() => {
      window.inBackground = false;
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('online'));
    });
    await p.waitForTimeout(450);
  }
  const warm = count();
  assert.equal(warm, Number(mode === 'real' || mode === 'background'), mode);
  if (mode !== 'background') assert(!paths.some(x => /\/(DayDetail-|month-|leaf-)|\/api\/almanac\/month$/.test(x)), mode);
  await p.locator('a[href="#/pick"]:visible').last().tap();
  await p.locator('.alm-grid .alm-cell[aria-current="date"]').waitFor();
  await p.locator('.alm-share-card .today-share button:enabled').first().waitFor();
  assert.equal(count(), 1, mode);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), mode, '自动预取', warm, '点击后共', count());
  await p.close();
}
(async () => {
  for (const e of [chromium, webkit]) {
    const b = await e.launch();
    try {
      for (const mode of ['real', 'cached', 'slow', 'missing', 'stale', 'highRTT', 'limited', 'cancel', 'leave', 'background']) await check(b, mode);
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
