// node e2e/pick-start-parallel.cjs http://127.0.0.1:54607/huangli/app/
// 使用本地发布包。区别下载与执行，并验证受限网络下同一次操作只查一次未安装的外壳。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function intent(browser) {
  const p = await browser.newPage({ locale: 'zh-CN', viewport: { width: 390, height: 810 } });
  try {
    await p.addInitScript(() => {
      window.lookups = 0;
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
      Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: {
        getRegistration: async () => { window.lookups++; return undefined; },
      } });
    });
    await p.goto(new URL('../', base).href);
    const link = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
    const counts = await link.evaluate(async a => {
      const over = () => a.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
      const press = () => a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
      over();
      await Promise.resolve();
      press();
      await Promise.resolve();
      const first = window.lookups;
      window.dispatchEvent(new Event('pageshow'));
      press();
      return [first, window.lookups, document.querySelectorAll('link[href*="/app/assets/"]').length];
    });
    assert.deepEqual(counts, [1, 2, 0]);
    console.log(browser.browserType().name(), '悬停与按下合并，后退重新检查，未预取应用文件');
  } finally { await p.close(); }
}

async function parallel(browser) {
  const p = await browser.newPage({ locale: 'zh-CN', viewport: { width: 375, height: 800 }, serviceWorkers: 'block' });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const errors = [];
  let files = 0;
  p.on('pageerror', e => errors.push(e.message));
  try {
    await p.route('**/assets/PickView-*.js', async route => {
      await gate;
      await route.continue().catch(() => {});
    });
    await p.route('**/assets/AlmanacLeaf-*.js', async route => {
      files++;
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()) + '\nwindow.leafReady = true;' });
    });
    await p.goto(base.href + '#/pick', { waitUntil: 'commit' });
    // 若把日签 import 串在 PickView.then 后面，这里会一直等不到。
    await p.waitForFunction(() => window.leafReady, null, { timeout: 15000 });
    assert.equal(await p.locator('.alm-grid').count(), 0);
    release();
    await p.locator('.alm-grid .alm-cell[aria-pressed=true]').first().waitFor();
    await p.locator('.alm-side .leaf-yiji').first().waitFor({ state: 'attached' });
    assert.equal(files, 1);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), '月历模块挂起时日签已经执行，恢复后只请求一次');
  } finally { release(); await p.close(); }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { await intent(browser); await parallel(browser); }
    finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
