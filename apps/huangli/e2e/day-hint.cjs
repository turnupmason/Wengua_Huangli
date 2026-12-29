// node e2e/day-hint.cjs http://127.0.0.1:52818/huangli/app/ （官网构建，接本地 API）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const date = '2027-01-05';
const route = '#/today?d=' + date;
const options = { viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', locale: 'zh-CN', serviceWorkers: 'block' };

// 指定日期的专题链接必须只读同版日签，损坏或错日才回退到实时接口。
async function datedTopic(b, stamp, mode) {
  const p = await b.newPage(options);
  const reads = [], errors = [];
  p.on('pageerror', e => errors.push(e.message));
  try {
    const month = stamp.slice(0, 7);
    if (mode === 'save') await p.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    });
    await p.route('**/daily/*/leaf-*.json', async r => {
      reads.push(new URL(r.request().url()).pathname.split('/').pop());
      if (mode === 'missing') return r.fulfill({ status: 404, body: '' });
      if (mode === 'wrong' || mode === 'old') {
        const data = await (await r.fetch()).json();
        if (mode === 'wrong') data.leaf.date = '1901-01-01';
        else data.rules += '-old';
        return r.fulfill({ json: data });
      }
      return r.continue();
    });
    await p.route('**/api/almanac/day?*', r => {
      reads.push(new URL(r.request().url()).searchParams.get('d'));
      return mode === 'ok' ? r.abort('failed') : r.continue();
    });
    await p.goto(base.href + '#/pick?e=kaiye&m=' + month + '&d=' + stamp, { waitUntil: 'domcontentloaded' });
    await p.locator('.alm-cell[data-date="' + stamp + '"][aria-pressed=true]').waitFor();
    await p.locator('.alm-side .leaf-yiji').waitFor({ state: 'attached' });
    const file = 'leaf-' + stamp + '.json';
    assert.deepEqual(reads, mode === 'ok' || mode === 'save' ? [file] : [file, stamp]);
    assert.deepEqual(errors, []);
    console.log(b.browserType().name(), '开业指定日', mode, reads);
  } finally { await p.close(); }
}

const html = require('node:fs').readFileSync('dist/index.html', 'utf8');
const stamp = /var range = '([0-9-]+),/.exec(html)[1];

async function check(engine) {
  const b = await engine.launch();
  try {
    const p = await b.newPage(options);
    const days = [];
    const errors = [];
    p.on('request', r => {
      const url = new URL(r.url());
      if (url.pathname.endsWith('/almanac/day')) days.push(url.searchParams.get('d'));
      if (url.pathname.includes('/daily/')) days.push(url.pathname.split('/').pop().replace(/^leaf-/, '').slice(0, 10));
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
    for (const mode of ['ok', 'wrong', 'old', 'missing', 'save']) await datedTopic(b, stamp, mode);
    if (engine !== chromium) return;

    // 拦住入口脚本，在应用执行前检查浏览器实际发出的请求。未选时区时按当地日期。
    for (const [hash, storage, expected] of [
      ['', {}, '2026-12-31'],
      [route, {}, date],
      ['#/today?d=2027-02-29', {}, null],
      ['#/today?d=2100-01-01', {}, null],
      ['#/pick?d=' + stamp, {}, stamp],
      ['#/pick?e=kaiye&m=' + stamp.slice(0, 7) + '&d=' + stamp, {}, stamp],
      ['#/pick?e=kaiye', {}, null],
      ['#/pick?e=kaiye&m=1902-01&d=' + stamp, {}, null],
      ['#/pick?d=2027-02-29', {}, null],
      ['#/pick?d=2004-02-29', {}, null],
      ['#/pick?d=' + stamp, { 'huangli.jia.v1': '{}' }, null],
      ['#/pro', {}, null],
      ['', { 'huangli.where': 'cn' }, null],
      ['', { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ where: 'cn' }] }) }, null],
    ]) {
      const q = await b.newPage(options);
      await q.clock.setFixedTime(new Date('2027-01-01T02:00:00Z'));
      await q.addInitScript(s => { for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); }, storage);
      const seen = [];
      await q.route(/\/api\/almanac\/day\?|\/daily\/(?!first-)[^/]+\/[^/]+\.json$/ /* 先摆的第一屏（first-）不是日签 */, r => {
        const url = new URL(r.request().url());
        seen.push(url.searchParams.get('d') || url.pathname.split('/').pop().replace(/^leaf-/, '').slice(0, 10));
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
