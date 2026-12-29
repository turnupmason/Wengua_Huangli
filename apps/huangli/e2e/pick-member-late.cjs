// 本地会员 API。先在资格确认期间切换日期，再交回服务器的真实测试响应。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地会员 API 测试');
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    try {
      const p = await b.newPage({ locale: 'zh-CN', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block',
        viewport: { width: 375, height: 812 } });
      const dates = [], errors = [];
      let modules = 0;
      p.on('pageerror', e => errors.push(e.message));
      p.on('request', r => {
        if (/\/DayDetail-[^/]*\.js/.test(r.url())) modules++;
        if (r.method() === 'POST' && r.postData()?.includes('"kind":"basis"')) dates.push(r.postDataJSON().date);
      });
      await p.route('**/api/entitlement*', async route => { await pending; await route.continue().catch(() => {}); });
      await p.goto(base.href + '#/pick?m=2027-01', { waitUntil: 'domcontentloaded' });
      const select = async date => {
        const selector = '.alm-cell[data-date="' + date + '"]';
        await p.locator(selector).press('Enter');
        await p.locator(selector + '[aria-pressed=true]').waitFor();
      };
      await select('2027-01-15');
      await p.locator('.alm-share-card .today-share button:enabled').first().waitFor();
      assert.equal(modules, 0);
      assert.deepEqual(dates, []);
      release();
      const basis = p.locator('.alm-basis[aria-busy=false]');
      await basis.waitFor();
      assert.deepEqual(dates, ['2027-01-15']);
      await select('2027-01-16');
      await basis.waitFor();
      assert.deepEqual(dates, ['2027-01-15', '2027-01-16']);
      assert.equal(modules, 1);
      assert.deepEqual(errors, []);
      console.log(engine.name(), '会员资格迟到，按新日期取依据，后续切日复用详情脚本');
    } finally { release(); await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
