// 本地官网构建，连接本地 API。node e2e/pick-return.cjs http://127.0.0.1:53185/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser) {
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 }, locale: 'zh-CN',
    timezoneId: 'Asia/Tokyo', serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const date = '2026-12-21';
  const pick = '#/pick?m=2026-12&d=' + date;
  await p.goto(base.href + pick);
  const rest = p.locator('.alm-side .leaf-rest');
  const summary = rest.locator('summary').first(); // 里面还分几组，各有一行
  await summary.waitFor();
  // 选日后再点已看过的日期，详情已缓存时，复制按钮应随日期一起恢复。
  const copy = p.locator('.alm-side .today-share button').last();
  const returnTo = async d => {
    const selector = '.alm-cell[data-date="' + d + '"]';
    await p.locator(selector).focus();
    await p.keyboard.press('Enter');
    await p.waitForFunction(s => document.querySelector(s)?.getAttribute('aria-pressed') === 'true', selector);
    await p.waitForFunction(() => document.querySelector('.alm-side .today-share button:enabled'));
  };
  await returnTo('2026-12-22');
  await p.evaluate(() => {
    window.copyStates = [];
    const observer = new MutationObserver(() => {
      const selected = document.querySelector('.alm-cell[aria-pressed=true]');
      const button = document.querySelector('.alm-side .today-share button');
      if (selected?.dataset.date === '2026-12-21' && button) {
        window.copyStates.push(button.disabled);
        if (!button.disabled) observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, attributes: true, subtree: true });
  });
  await returnTo(date);
  assert(await copy.isEnabled());
  assert.equal(await p.evaluate(() => window.copyStates[0]), false, '已缓存的日期不应该闪回加载中');
  const count = Number((await summary.textContent()).match(/\d+/)[0]);
  assert(count > 20);
  const links = rest.locator('a');
  await summary.press('Enter');
  await links.first().waitFor();
  assert.equal(await links.count(), count);
  for (const url of await links.evaluateAll(nodes => nodes.map(a => a.hash))) {
    const q = new URLSearchParams(url.split('?')[1]);
    assert.equal(q.get('d'), date);
    assert.equal(q.get('m'), date.slice(0, 7));
    assert(q.get('e') && q.get('e') !== 'undefined');
  }
  await summary.press('Space');
  await links.first().waitFor({ state: 'hidden' });
  await summary.press('Enter');
  await links.first().waitFor();
  assert.equal(await links.count(), count);
  await links.first().press('Enter');
  await p.waitForFunction(() => location.hash.includes('e='));
  await p.goBack();
  await summary.waitFor();
  // 模拟用户回到原本很长、折叠后变短的页面，恢复位置期间又换了标签。
  await p.evaluate(() => { location.hash = '#/today'; });
  await p.locator('.today-hours').first().waitFor();
  await p.waitForTimeout(350);
  await p.evaluate(hash => {
    history.replaceState({ ...history.state, y: document.documentElement.scrollHeight + 10000 }, '', location.href);
    location.hash = hash;
  }, pick);
  await summary.waitFor();
  await p.goBack();
  await p.locator('.today-hours').first().waitFor();
  await p.evaluate(hash => { location.hash = hash; }, pick);
  await summary.waitFor();
  await p.waitForTimeout(3500);
  const y = await p.evaluate(() => scrollY);
  assert(y < 5, '旧页的延迟定位不应滚动新页面，实际位置 ' + y);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), { count, date, y });
  await p.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try { await check(b); } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
