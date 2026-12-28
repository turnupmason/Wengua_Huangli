// 在浏览器内暂缓入口脚本。检查快速月历、跨月、极值及接管，不向服务器写数据。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost', 'wengualabs.com'].includes(url.hostname)) throw Error('仅限黄历');
async function test(b, width, fan) {
  const p = await b.newPage({ locale: fan ? 'zh-TW' : 'zh-CN', serviceWorkers: 'block',
    timezoneId: 'America/New_York', viewport: { width, height: 740 }, colorScheme: fan ? 'dark' : 'light' });
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const errors = [];
  p.on('pageerror', err => errors.push(err.message));
  await p.route(/\/index-[\w-]+\.js$/, async route => { await hold; await route.continue().catch(() => {}); });
  const path = fan ? '#/pick?e=banjia&m=2028-01' : '#/pick?m=2028-01';
  await p.addInitScript(() => { localStorage.setItem('huangli.fs', '超大'); });
  try {
    await p.goto(url + path, { waitUntil: 'commit' });
    const grid = p.locator('.boot-month');
    const field = p.locator('#boot-date');
    await grid.waitFor();
    const count = await p.evaluate(() => history.length);
    assert.equal(await grid.locator('[data-day]').count(), 31);
    assert.equal(await grid.locator('[data-day="2028-01-01"]').evaluate(el => el.style.gridColumnStart), '6');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.ok(await grid.locator('button').evaluateAll(all => all.every(e =>
      e.clientWidth >= 28 && e.clientHeight >= 44 && e.scrollWidth <= e.clientWidth + 1)));
    if (b.browserType().name() === 'chromium' && process.env.HUANGLI_QA_SHOTS) await p.screenshot({ path: process.env.HUANGLI_QA_SHOTS + '/' + b.browserType().name() + width + '.png', fullPage: true });
    // Tab 只停一天。移动焦点不能误选或改写专题。
    const tabDay = grid.locator('[data-day][tabindex="0"]');
    const focusedDay = () => p.evaluate(() => document.activeElement.dataset.day);
    assert.equal(await tabDay.count(), 1);
    await grid.locator('.boot-next').press('Tab');
    assert.equal(await focusedDay(), '2028-01-01');
    await p.keyboard.press('ArrowDown');
    assert.equal(await focusedDay(), '2028-01-08');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await focusedDay(), '2028-01-07');
    assert.equal(await tabDay.getAttribute('data-day'), '2028-01-07');
    assert.ok(await tabDay.evaluate(b => b.clientHeight >= 52 && Number.parseFloat(getComputedStyle(b).outlineOffset) >= 0));
    assert.equal(new URL(p.url()).hash, path);
    await grid.locator('[data-day="2028-01-31"]').press('ArrowRight');
    assert.equal(await focusedDay(), '2028-02-01');
    assert.equal(await field.inputValue(), '');
    assert.doesNotMatch(p.url(), /[?&]d=/);
    await p.keyboard.press('ArrowUp');
    assert.equal(await focusedDay(), '2028-01-25');
    assert.equal(await tabDay.count(), 1);
    await grid.locator('.boot-next').press('Enter');
    assert.equal(await grid.locator('[data-day]').count(), 29);
    assert.match(p.url(), /m=2028-02/);
    await grid.locator('[data-day="2028-02-29"]').click();
    assert.match(p.url(), /d=2028-02-29/);
    assert.equal(await grid.locator('[aria-pressed=true]').count(), 1);
    await grid.locator('.boot-prev').click();
    assert.doesNotMatch(p.url(), /[?&]d=/);
    assert.equal(await field.inputValue(), '');
    // 翻到起止月份后，回车应能选日，不能直接把人带回刚才的月份。
    await field.fill('1901-03-25');
    await grid.locator('.boot-prev').press('Enter');
    assert.equal(await focusedDay(), '1901-02-19');
    await p.keyboard.press('Enter');
    assert.match(p.url(), /d=1901-02-19/);
    await field.fill('2099-11-15');
    await grid.locator('.boot-next').press('Enter');
    assert.equal(await focusedDay(), '2099-12-01');
    await p.keyboard.press('Enter');
    assert.match(p.url(), /d=2099-12-01/);
    await field.fill('1901-02-19');
    assert(await grid.locator('.boot-prev').isDisabled());
    assert(await grid.locator('[data-day="1901-02-18"]').isDisabled());
    await tabDay.press('ArrowLeft');
    assert.equal(await focusedDay(), '1901-02-19');
    await field.fill('2099-12-31');
    await tabDay.press('ArrowRight');
    assert.equal(await focusedDay(), '2099-12-31');
    assert(await grid.locator('.boot-next').isDisabled());
    await field.fill('');
    assert.equal(new URL(p.url()).hash, path);
    await grid.locator('[data-day="2028-01-15"]').press('Enter');
    assert.equal(await p.evaluate(() => history.length), count);
    const selected = new URL(p.url()).hash;
    if (fan) assert.match(selected, /e=banjia/);
    if (width === 375) await p.keyboard.press('ArrowRight');
    release();
    await p.locator('.alm-cell[data-date="2028-01-15"][aria-pressed=true]').waitFor();
    assert.equal(await grid.count(), 0);
    assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('data-date')), width === 375 ? '2028-01-16' : '2028-01-15');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('data-date')), width === 375 ? '2028-01-17' : '2028-01-16');
    assert.equal(new URL(p.url()).hash, selected);
    if (!fan) {
      const hint = p.locator('.alm-calnote .alm-nw').filter({ hasText: '看宜忌' });
      assert.equal(await hint.count(), 1);
      assert.equal(await hint.evaluate(el => el.getClientRects().length), 1);
      for (const el of await p.locator('.pick-layout-m button:visible').all()) assert((await el.boundingBox()).height >= 44);
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(b.browserType().name(), width, selected, '超大字、闰日、边界、跨月、键盘及接管通过');
  } finally { release(); await p.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const width of [280, 375, 1280]) await test(b, width, width === 280);
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
