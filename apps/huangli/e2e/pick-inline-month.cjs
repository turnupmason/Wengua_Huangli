// 生产构建、本地 API。即使独立月历文件和接口都卡住，入口附带的两个月仍可使用。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const html = readFileSync('dist/index.html', 'utf8');
const files = JSON.parse(/window.__huangliMonthFiles = (\{[^;]+\});/.exec(html)[1]);
const months = Object.keys(files).sort().slice(2, 4);
const expected = Object.fromEntries(months.map(m => [m, JSON.parse(readFileSync('dist/' + files[m], 'utf8'))]));

async function check(b, route) {
  const p = await b.newPage({ viewport: { width: 375, height: 812 }, locale: 'zh-CN',
    timezoneId: 'Asia/Tokyo', serviceWorkers: 'block' });
  await p.clock.setFixedTime(new Date(months[0] + '-18T02:00:00Z'));
  const errors = [], requests = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => requests.push(new URL(r.url()).pathname));
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { effectiveType: 'slow-2g' }, configurable: true });
    localStorage.setItem('huangli.days.v2', 'null');
    window.monthReads = [];
    const orig = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (/\/assets\/month-|\/api\/almanac\/month$/.test(url.pathname)) {
        window.monthReads.push(url.pathname);
        return new Promise(() => {});
      }
      return orig(input, init);
    };
  });
  const target = route === 'topic' ? 'pick?e=banjia&m=' + months[0] : route === 'dated'
    ? 'pick?e=jiaqu&m=' + months[0] + '&d=' + months[0] + '-18' : route;
  await p.goto(base.href + '#/' + target, { waitUntil: 'domcontentloaded' });
  if (route === 'today') {
    await p.locator('.today-hours').first().waitFor();
    await p.locator('a[href="#/pick"]:visible').last().press('Enter');
  }
  await p.locator('#root .alm-grid .alm-cell[aria-current="date"]').waitFor();
  if (route === 'dated') await p.locator('.alm-cell[aria-pressed=true][data-date="' + months[0] + '-18"]').waitFor();
  if (route !== 'topic') {
    // 指定事项的分享已单列在依据卡后，仍需同时确认依据和可用的复制按钮。
    await p.locator('.alm-side .alm-basis').first().waitFor();
    await p.locator('.alm-side .alm-share-card .today-share button:enabled').filter({ hasText: '复制文字' }).waitFor();
  }
  assert.deepEqual(await p.evaluate(() => window.__huangliInitialMonths), expected);
  if (route === 'pick') {
    // 此页固定了时钟，Resource Timing 在模拟时钟下可能为空。冷开时序另见 pick-priority。
    assert.equal(await p.locator('link[data-page-hint][href*="DayDetail-"]').count(), 0);
    assert.equal(requests.filter(x => /\/DayDetail-[\w-]+\.js/.test(x)).length, 0);
  }
  for (const [i, m] of [months[0], months[1], months[0]].entries()) {
    if (i) await p.getByRole('button', { name: i === 1 ? '下个月' : '上个月', exact: true }).press('Enter');
    await p.locator('#root .alm-grid .alm-cell[data-date="' + m + '-15"]').waitFor();
    await p.waitForFunction(() => document.querySelectorAll('#root .alm-grid').length === 1); // 翻过去的那个月退场以后再数
    // 本月过完的几周收起来，只剩后面的
    const shown = await p.locator('#root .alm-grid .alm-cell').evaluateAll(a => a.map(x => x.dataset.date));
    const all = expected[m].cells.map(x => x.date);
    assert(shown.length >= (m === months[0] ? 7 : all.length));
    assert.deepEqual(shown, all.slice(-shown.length));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375);
  }
  assert.deepEqual(await p.evaluate(() => window.monthReads), []);
  assert.deepEqual(errors, []);
  console.log(b.browserType().name(), route, '月历文件与接口均挂起，本月、下月及返回可用，未产生额外月历请求');
  await p.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try { for (const route of ['pick', 'today', 'topic', 'dated']) await check(b, route); }
    finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
