// node e2e/day-hint.cjs http://127.0.0.1:52818/huangli/app/ （官网构建，接本地 API）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const date = '2027-01-05';
const route = '#/today?d=' + date;
const options = { viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', locale: 'zh-CN', serviceWorkers: 'block' };

async function check(engine) {
  const b = await engine.launch();
  try {
    const p = await b.newPage(options);
    const days = [];
    const errors = [];
    p.on('request', r => {
      const url = new URL(r.url());
      if (url.pathname.endsWith('/almanac/day')) days.push(url.searchParams.get('d'));
      if (url.pathname.includes('/daily/')) days.push(url.pathname.split('/').pop().slice(0, 10));
    });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + route, { waitUntil: 'domcontentloaded' });
    await p.locator('.leaf-yiji').waitFor();
    assert.equal(await p.evaluate(() => window.__huangliDay), undefined);
    assert.equal(days.filter(d => d === date).length, 1, '日签只取一次');
    // 日期已出现在首屏时就应能立即刷新，无须等待下一次普通 effect。
    assert(await p.evaluate(d => Object.values(JSON.parse(localStorage.getItem('huangli.days.v2') || '{}'))
      .some(leaf => leaf.date === d), date), '已显示的公开日签应已保存');
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.locator('.leaf-yiji').waitFor();
    assert.equal(await p.evaluate(() => window.__huangliDay), undefined);
    assert.equal(days.filter(d => d === date).length, 1, '重开命中本机缓存');
    assert.deepEqual(errors, []);
    await p.close();
    console.log(engine.name(), '首访只请求一次，刷新走缓存');
    if (engine !== chromium) return;

    // 拦住入口脚本，在应用执行前检查浏览器实际发出的请求。未选时区时按当地日期。
    for (const [hash, storage, expected] of [
      ['', {}, '2026-12-31'],
      [route, {}, date],
      ['#/today?d=2027-02-29', {}, null],
      ['#/today?d=2100-01-01', {}, null],
      ['#/pick?d=' + date, {}, null],
      ['#/pro', {}, null],
      ['', { 'huangli.where': 'cn' }, null],
      ['', { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ where: 'cn' }] }) }, null],
    ]) {
      const q = await b.newPage(options);
      await q.clock.setFixedTime(new Date('2027-01-01T02:00:00Z'));
      await q.addInitScript(s => { for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); }, storage);
      const seen = [];
      await q.route(/\/api\/almanac\/day\?|\/daily\/[^/]+\/[^/]+\.json$/, r => {
        const url = new URL(r.request().url());
        seen.push(url.searchParams.get('d') || url.pathname.split('/').pop().slice(0, 10));
        return r.abort('failed');
      });
      let release;
      const wait = new Promise(done => { release = done; });
      await q.route('**/assets/index-*.js', async r => { await wait; await r.continue(); });
      await q.goto(base + hash, { waitUntil: 'commit' });
      await q.locator('.boot-main').waitFor();
      assert.equal(await q.evaluate(() => !!window.__huangliDay), !!expected);
      if (expected) assert.equal(await q.evaluate(() => window.__huangliDay.data), null);
      assert.deepEqual(seen, expected ? [expected] : [], hash);
      assert.equal(await q.locator('.boot-main p[role=status] button').count(), 0);
      release();
      await q.close();
    }
    console.log('跨年本地日期、指定日、无效日、其他栏目、办事地与预载失败通过');
  } finally { await b.close(); }
}
(async () => {
  await check(chromium);
  await check(webkit);
})().catch(e => { console.error(e); process.exitCode = 1; });
