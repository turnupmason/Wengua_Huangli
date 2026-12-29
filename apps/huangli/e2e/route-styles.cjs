// 生产构建合并样式后也要保持手机端导航、月历和按需栏目可用。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const root = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost', 'wengualabs.com'].includes(root.hostname)) throw Error('仅限黄历站点');

async function check(browser, width, large) {
  const p = await browser.newPage({ viewport: { width, height: 800 }, serviceWorkers: 'block',
    reducedMotion: 'reduce', locale: large ? 'zh-TW' : 'zh-CN', colorScheme: width === 320 ? 'dark' : 'light' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  try {
    if (large) await p.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
    await p.goto(root + '#/pick', { waitUntil: 'domcontentloaded' });
    await p.locator('.alm-cell:enabled').first().waitFor();
    const styles = await p.evaluate(() => [...document.styleSheets].map(s => s.href).filter(Boolean));
    assert(!styles.some(url => /\/(ProHome|ProView|DianjiView)-/.test(url)));
    for (const [path, ready] of [['pro', '.pro-edition .pro-check'], ['dianji', '.dj-head h1'], ['tuisuan', '.dj-tools a'], ['pick', '.alm-cell:enabled']]) {
      await p.goto(root + '#/' + path);
      await p.locator(ready).first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      const state = await p.evaluate(() => {
        const box = elem => elem.getBoundingClientRect();
        const labels = [...document.querySelectorAll('.pro-edition .pro-check')];
        return {
          width: document.documentElement.scrollWidth,
          padding: parseFloat(getComputedStyle(document.querySelector('main')).paddingLeft),
          labels: labels.length,
          spill: labels.some(label => {
            const b = box(label);
            const range = document.createRange();
            range.selectNodeContents(label.querySelector('small'));
            return [...range.getClientRects()].some(line => line.left < b.left - 1 || line.right > b.right + 1);
          }),
        };
      });
      console.log(browser.browserType().name(), width, large ? '大字' : '常规', path, JSON.stringify(state));
      assert.equal(state.width, width);
      assert(state.padding > 0, '全局样式未在手机加载');
      if (path === 'pro') assert.equal(state.labels, 2);
      assert(!state.spill);
    }
    assert.deepEqual(errors, []);
  } finally { await p.close(); }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [280, 320, 375, 390, 1280]) await check(browser, width, false);
      await check(browser, 320, true);
    } finally { await browser.close(); }
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
