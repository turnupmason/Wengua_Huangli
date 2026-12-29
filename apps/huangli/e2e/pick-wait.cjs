// 入口还没执行时先选日期。只在测试浏览器内延迟静态脚本，不修改服务端。
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const url = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1', 'wengualabs.com'].includes(url.hostname)) throw Error('仅限黄历');

async function check(browser, engine, mode) {
  const plain = mode === 'react';
  const restricted = mode === 'join';
  const p = await browser.newPage({
    serviceWorkers: 'block', locale: plain ? 'zh-CN' : 'zh-TW', colorScheme: plain ? 'light' : 'dark',
    viewport: { width: plain ? 280 : 320, height: 640 }, timezoneId: 'Asia/Tokyo'
  });
  let release;
  const held = new Promise(done => { release = done; });
  const errors = [];
  let requests = 0;
  p.on('pageerror', e => errors.push(e.message));
  await p.route(plain ? /\/react-[\w-]+\.js$/ : /\/index-[\w-]+\.js$/, async r => {
    requests++;
    await held;
    await r.continue().catch(() => {});
  });
  try {
    const start = plain ? '#/pick' : restricted ? '#/pick?join=1' : '#/pick?e=banjia&m=2027-01';
    await p.goto(url + start, { waitUntil: 'commit' });
    const field = p.locator('#boot-date');
    if (restricted) {
      await p.locator('.boot-main p[role=status] button').waitFor({ timeout: 30000 });
      assert.equal(await field.count(), 0);
      assert.equal(new URL(p.url()).hash, start);
    } else {
      await field.waitFor({ timeout: 25000 });
      assert.equal(await field.getAttribute('min'), '1901-02-19');
      assert.equal(await field.getAttribute('max'), '2099-12-31');
      assert.equal(await field.evaluate(f => !!f.closest('[aria-hidden=true]')), false);
      assert.match(await p.locator('label[for=boot-date]').innerText(), plain ? /先选日期/ : /先選日期/);
      const history = await p.evaluate(() => window.history.length);
      const choose = date => field.evaluate((f, date) => {
        f.value = date;
        f.dispatchEvent(new Event('change', { bubbles: true }));
      }, date);
      await choose('1901-02-18');
      assert.equal(new URL(p.url()).hash, start);
      await choose('2027-02-29');
      assert.equal(new URL(p.url()).hash, start);
      await choose('2028-02-29');
      assert.match(p.url(), /d=2028-02-29/);
      await field.fill('');
      assert.equal(new URL(p.url()).hash, start, '清空后必须撤销临时日期');
      assert.doesNotMatch(await p.locator('#boot-date-note').innerText(), /2028-02-29/);
      if (await field.evaluate(f => f.type === 'text')) {
        await field.fill('20270229');
        assert.equal(await field.getAttribute('aria-invalid'), 'true');
        assert.equal(new URL(p.url()).hash, start);
      }
      // 浏览器临时拒绝写历史记录时，不应显示已选成功；恢复后同一天仍可重试。
      await p.evaluate(() => { history.replaceState = () => { throw new Error('blocked'); }; });
      await choose('2028-02-29');
      assert.equal(new URL(p.url()).hash, start);
      assert.match(await p.locator('#boot-date-note').innerText(), /重新选|重新選/);
      await p.evaluate(() => { delete history.replaceState; });
      await choose('2028-02-29');
      assert.match(p.url(), /d=2028-02-29/);
      const native = await field.evaluate(f => f.type === 'date');
      await field.fill(native ? '2027-02-16' : '20270216');
      await field.blur();
      const q = new URLSearchParams(p.url().split('?')[1]);
      assert.equal(q.get('d'), '2027-02-16');
      assert.equal(q.get('m'), '2027-02');
      assert.equal(q.get('e'), plain ? null : 'banjia');
      assert.equal(await p.evaluate(() => window.history.length), history);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), p.viewportSize().width);
      assert(await field.evaluate(f => f.getBoundingClientRect().height >= 44));
      if (plain) await p.locator('.boot-main p[role=status] button').waitFor({ timeout: 20000 });
      release();
      await p.locator('.alm-cell[data-date="2027-02-16"][aria-pressed=true]').waitFor();
      await p.locator('.alm-side .alm-basis').first().waitFor({state:'attached'});
      assert.equal(await field.count(), 0);
    }
    assert.equal(requests, 1);
    assert.deepEqual(errors, []);
    console.log(engine, mode, 'ok');
  } finally { release(); await p.close(); }
}

(async () => {
  for (const e of [chromium, webkit]) {
    const b = await e.launch();
    try { for (const mode of ['react','main','join']) await check(b, e.name(), mode); }
    finally { await b.close(); }
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
