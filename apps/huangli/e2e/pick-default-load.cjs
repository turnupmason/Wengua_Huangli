// 本地 build:site 和本地 API。node e2e/pick-default-load.cjs http://127.0.0.1:53195/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('只用本地测试站');

async function check(browser, mode) {
  const p = await browser.newPage({ viewport: {width: 375, height: 812}, locale: 'zh-CN',
    timezoneId: 'America/Los_Angeles', serviceWorkers: 'block' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  // 洛杉矶仍是 12 月 31 日，北京已是下一年。
  await p.clock.setFixedTime(new Date('2026-12-31T20:00:00Z'));
  const outage = mode === 'retryText' || mode === 'retryCopy';
  let blocked = outage;
  if (outage) await p.route('**/api/almanac/day?*', route => blocked
    ? route.fulfill({ status: 503, body: '{}' }) : route.continue());
  await p.addInitScript(mode => {
    if (mode === 'zone') localStorage.setItem('huangli.where', 'cn');
    if (mode === 'family') localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{where: 'cn'}] }));
    if (mode === 'cold') localStorage.setItem('huangli.month.v1', '{');
    if (mode === 'save') Object.defineProperty(navigator, 'connection', {value: {saveData: true}, configurable: true});
    if (mode === 'noFrame') window.requestAnimationFrame = () => 0;
    const original = window.fetch.bind(window);
    window.dayReads = [];
    window.fetch = (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (url.pathname.endsWith('/api/almanac/day')) {
        const d = url.searchParams.get('d');
        window.dayReads.push({ d, early: !document.querySelector('.app'), priority: init?.priority });
        if (window.dayReads.length === 1) {
          if (mode === 'wrong') return Promise.resolve(Response.json({date: '2027-01-01', ganzhi: '甲子', yi: [], ji: []}));
          if (mode === 'stuck') return new Promise(() => {});
        }
      }
      return original(input, init);
    };
  }, mode);
  const selected = ['family','zone'].includes(mode) ? '2027-01-01' : '2026-12-31';
  const early = !['save','family','zone'].includes(mode);
  const retry = ['wrong','stuck'].includes(mode);
  await p.goto(base.href + '#/pick', {waitUntil:'domcontentloaded'});
  if (outage) {
    const text = p.locator('.alm-side .leaf-wait button');
    const copy = p.locator('.alm-basis .is-error button');
    await text.waitFor();
    await copy.waitFor();
    assert.equal(await p.evaluate(() => window.dayReads.length), 2);
    blocked = false;
    await (mode === 'retryText' ? text : copy).press('Enter');
  }
  await p.waitForFunction(() => document.querySelector('.alm-side .leaf-yiji') &&
    document.querySelector('.alm-side .today-share button:enabled'), null, {polling: 80, timeout: 16000});
  assert.equal(await p.locator('.alm-grid .alm-cell[aria-pressed=true]').getAttribute('data-date'), selected);
  const reads = await p.evaluate(() => window.dayReads);
  assert.deepEqual(reads.map(x => x.d), Array(outage ? 3 : retry ? 2 : 1).fill(selected));
  assert.equal(reads[0].priority === 'low', early);
  if (early) assert(reads[0].early);
  if (mode === 'cold') {
    await p.goto(base.href + '#/pick');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.locator('.alm-side .leaf-yiji').waitFor();
    assert.deepEqual(await p.evaluate(() => window.dayReads), []);
  }
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), mode, selected, reads.length);
  await p.close();
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const mode of ['cold','zone','family','save','wrong','stuck','noFrame','retryText','retryCopy']) await check(b, mode);
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
