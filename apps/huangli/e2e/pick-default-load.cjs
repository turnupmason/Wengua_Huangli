// 本地 build:site 和本地 API。node e2e/pick-default-load.cjs http://127.0.0.1:53195/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('只用本地测试站');

const { readdirSync } = require('node:fs');
const daily = 'dist/daily/' + /var range = '[0-9-]+,[0-9-]+,([a-f0-9]+)'/.exec(require('node:fs').readFileSync('dist/index.html', 'utf8'))[1];
const buildDay = readdirSync(daily).filter(x => x.startsWith('leaf-')).sort()[14].slice(5,15);

async function check(browser, mode) {
  const p = await browser.newPage({ viewport: {width: 375, height: 812}, locale: 'zh-CN',
    timezoneId: 'America/Los_Angeles', serviceWorkers: 'block' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  // 洛杉矶仍是 12 月 31 日，北京已是下一年。
  const custom = ['zone', 'family'].includes(mode);
  const date = custom ? '2026-12-31' : mode === 'outside' ? '2004-02-29' : buildDay;
  await p.clock.setFixedTime(new Date(date + 'T20:00:00Z'));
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
    // 模拟主线程暂停后，超时任务排在已经收完的 JSON 回调前面。无需真实阻塞测试机。
    let finish;
    if (mode === 'busy' || mode === 'busyStuck') {
      const schedule = window.setTimeout.bind(window);
      window.setTimeout = (fn, ms, ...args) => {
        if (ms !== 1800 || window.deadlineSet) return schedule(fn, ms, ...args);
        window.deadlineSet = true;
        return schedule(() => {
          window.lateTimer = true;
          fn();
          if (mode === 'busy') finish?.();
        }, ms + 150);
      };
    }
    window.dayReads = [];
    window.aborted = 0;
    window.fetch = (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      const file = /\/daily\/[\da-f]+\/leaf-(\d{4}-\d\d-\d\d)\.json$/.exec(url.pathname);
      if (file || url.pathname.endsWith('/api/almanac/day')) {
        const d = file ? file[1] : url.searchParams.get('d');
        window.dayReads.push({ d, file: !!file, early: !document.querySelector('.app'), priority: init?.priority });
        // 精简文件缺失时，首次接口连接也可能被中断。只允许再读一次。
        if (mode === 'interrupt' && window.dayReads.length === 2) return Promise.reject(new TypeError('network interrupted'));
        if (window.dayReads.length === 1) {
          if (mode === 'busy' || mode === 'busyStuck') {
            init.signal.addEventListener('abort', () => { window.aborted++; });
            return original(input, init).then(async response => {
              const data = await response.json();
              return { ok: true, json: () => new Promise(resolve => { finish = () => resolve(data); }) };
            });
          }
          if (mode === 'wrong' || mode === 'oldRules') return original(input, init).then(async response => {
            const data = await response.json();
            if (mode === 'wrong') data.leaf.date = '2000-01-01';
            else data.rules = 'old';
            return Response.json(data);
          });
          if (file && ['missing','interrupt','retryText','retryCopy'].includes(mode)) return Promise.resolve(new Response('', { status: 404 }));
          if (mode === 'stuck' || mode === 'body') {
            init.signal.addEventListener('abort', () => { window.aborted++; });
            const never = new Promise(() => {});
            return mode === 'body' ? Promise.resolve({ ok: true, json: () => never }) : never;
          }
        }
      }
      return original(input, init);
    };
  }, mode);
  const selected = custom ? '2027-01-01' : date;
  const early = !['save','family','zone'].includes(mode);
  const retry = ['wrong','stuck','busyStuck','missing','oldRules','body'].includes(mode);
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
  assert.deepEqual(reads.map(x => x.d), Array(outage || mode === 'interrupt' ? 3 : retry ? 2 : 1).fill(selected));
  assert.equal(reads[0].priority === 'low', early);
  if (early) assert(reads[0].early);
  assert.equal(reads[0].file, mode === 'save' || (early && mode !== 'outside'));
  if (mode === 'save') assert.equal(reads[0].early, false);
  assert(reads.slice(1).every(x => !x.file));
  if (mode === 'busy' || mode === 'busyStuck') assert(await p.evaluate(() => window.lateTimer));
  if (mode === 'busy') assert.equal(await p.evaluate(() => window.aborted), 0);
  if (mode === 'stuck' || mode === 'body' || mode === 'busyStuck') assert.equal(await p.evaluate(() => window.aborted), 1);
  if (mode === 'cold') {
    const share = p.locator('.alm-side .alm-basis .alm-lock + .today-share');
    await share.waitFor();
    const gap = await share.evaluate(el => el.getBoundingClientRect().top - el.previousElementSibling.getBoundingClientRect().bottom);
    assert(gap >= 9.5, '复制区紧贴开通卡 ' + gap);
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
      for (const mode of ['cold','zone','family','save','outside','wrong','oldRules','missing','interrupt','busy','busyStuck','body','stuck','noFrame','retryText','retryCopy']) await check(b, mode);
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
