// 本地发布包。模拟入口响应迟到且主脚本仍在路上，确认首个脚本内就可操作，接管时保留最后一次选择。
// node e2e/pick-late-handoff.cjs http://127.0.0.1:54507/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, width, locale) {
  const p = await browser.newPage({ locale, serviceWorkers: 'block', viewport: { width, height: 740 } });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  let release;
  const held = new Promise(resolve => { release = resolve; });
  try {
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
      localStorage.setItem('huangli.fs', '超大');
    });
    await p.route('**/assets/index-*.js', async route => {
      await held;
      await route.continue().catch(() => {});
    });
    const html = await (await p.request.get(base.href)).text();
    const months = JSON.parse(html.match(/window.__huangliInitialMonths = (\{[^;]+\});/)[1]);
    const month = Object.keys(months).sort()[0];
    await p.route(base.href, async route => {
      await new Promise(resolve => setTimeout(resolve, 400));
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: html.replace(
        'window.__huangliBootUI();',
        'window.__huangliBootUI(); window.firstDays = document.querySelectorAll(".boot-month [data-day]:enabled").length;'
      ) });
    });
    await p.goto(base.href + '#/pick?m=' + month, { waitUntil: 'commit' });
    await p.waitForFunction(() => typeof window.firstDays === 'number');
    assert(await p.evaluate(() => window.firstDays >= 28), '入口迟到后仍需下一轮定时器');
    const grid = p.locator('.boot-month');
    await grid.locator('[data-day="' + month + '-08"]').press('Enter');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    const chosen = month + '-15';
    assert.equal(await p.locator('#boot-date').inputValue(), chosen);
    release();
    await p.locator('.alm-grid .alm-cell[data-date="' + chosen + '"][aria-pressed=true]').waitFor();
    await p.locator('.alm-side .leaf-yiji').first().waitFor({ state: 'attached' });
    assert.equal(await p.locator('.alm-side .leaf-day').first().innerText(), '15');
    assert.equal(await p.locator('.boot-month').count(), 0);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, locale, chosen, '迟到入口同步选日、二次改选、正式月历与宜忌一致');
  } finally {
    release();
    await p.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      await check(browser, 320, 'zh-TW');
      await check(browser, 390, 'zh-CN');
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
