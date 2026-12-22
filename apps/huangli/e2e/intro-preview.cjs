// node e2e/intro-preview.cjs http://127.0.0.1:54507/huangli/
// 在本地拦截介绍页的免费预告。慢的次月不应拖住本月，省流量模式不自动查。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, metered) {
  const page = await browser.newPage({ viewport: { width: 320, height: 760 },
    locale: metered ? 'zh-HK' : 'zh-CN', serviceWorkers: 'block' });
  const calls = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let release;
  const held = new Promise(resolve => { release = resolve; });
  try {
    await page.addInitScript(saveData => Object.defineProperty(navigator, 'connection',
      { value: { saveData, effectiveType: '4g', downlink: 10 }, configurable: true }), metered);
    await page.route('**/api/almanac/teaser?*', async route => {
      const q = new URL(route.request().url()).searchParams;
      const id = q.get('e'), month = q.get('m');
      calls.push(id);
      if (id === 'qiyue' || (id === 'banjia' && month !== q.get('from').slice(0, 7))) await held;
      const date = q.get('from');
      await route.fulfill({ json: { top: 1, best: { date, tier: '上吉' } } }).catch(() => {});
    });
    await page.goto(base.href + (metered ? '?lang=zh-Hant' : ''));
    const out = page.locator('.ask-out');
    const select = id => page.locator('.ask-list [data-e="' + id + '"]').press('Enter');
    if (metered) {
      assert.deepEqual(calls, []);
      await select('banjia');
    }
    await page.locator('.ask-out[href*="e=banjia"][href*="&d="]').waitFor({ timeout: 3700 });
    assert(calls.length >= 1 && calls.length <= (metered ? 1 : 2));
    assert.equal(await out.locator('.ask-s').innerText(), '上吉');
    await select('qiyue');
    await select('jiaqu');
    assert.match(await out.getAttribute('href'), /pick\?e=jiaqu$/);
    assert.equal(await out.locator('.ask-s').innerText(), '');
    await page.waitForTimeout(4750);
    assert.equal(new URL(page.url()).pathname, base.pathname);
    assert.match(await out.getAttribute('href'), /pick\?e=jiaqu$/);
    // 超时后同一事项应可重新请求。得到有效答复后才转入指定日期。
    release();
    await select('qiyue');
    await page.locator('.ask-out[href*="e=qiyue"][href*="&d="]').waitFor();
    const chosen = new URL(await out.getAttribute('href'), base).hash.split('&d=')[1];
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await out.press('Enter');
    await page.locator('.alm-grid [data-date="' + chosen + '"][aria-pressed=true]').waitFor();
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), metered ? '省流量' : '普通', '按需预告、慢次月、改选、超时恢复与指定日通过');
  } finally {
    release();
    await page.close();
  }
}
// 模拟主线程暂停，旧的超时任务比已有响应的回调先运行。
async function delayedTimer(browser) {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  try {
    await page.addInitScript(() => {
      const now = performance.now.bind(performance);
      const later = window.setTimeout.bind(window);
      let skew = 0;
      performance.now = () => now() + skew;
      window.setTimeout = (f, ms, ...args) => {
        if (ms !== 12000) return later(f, ms, ...args);
        return later(() => {
          skew = 12500;
          f();
          queueMicrotask(() => window.releasePreview());
        }, 0);
      };
      Object.defineProperty(navigator, 'connection', { value: { saveData: false, downlink: 10 } });
      const fetch = window.fetch.bind(window);
      const ready = new Promise(resolve => { window.releasePreview = resolve; });
      window.fetch = (url, init) => {
        if (!String(url).includes('/almanac/teaser?')) return fetch(url, init);
        const date = new URL(url, location.href).searchParams.get('from');
        return ready.then(() => ({ ok: true, json: async () => ({ top: 1, best: { date, tier: '上吉' } }) }));
      };
    });
    await page.goto(base.href);
    await page.locator('.ask-out[href*="e=banjia"][href*="&d="]').waitFor({ timeout: 6000 });
    console.log(browser.browserType().name(), '迟到的定时器没有丢掉已到的预告');
  } finally { await page.close(); }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      await delayedTimer(browser);
      await check(browser, false);
      await check(browser, true);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
