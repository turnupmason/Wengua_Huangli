// 官网构建 + 本地黄历 API。node e2e/pick-boundaries.cjs http://127.0.0.1:端口/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2];
const cell = d => '.alm-grid .alm-cell[data-date="' + d + '"]';

async function exercise(engine) {
  const b = await engine.launch();
  const opts = { serviceWorkers: 'block', timezoneId: 'Asia/Shanghai', locale: 'zh-CN', viewport: { width: 360, height: 780 } };
  const errors = [];
  try {
    const p = await b.newPage(opts);
    p.setDefaultTimeout(25000);
    p.on('pageerror', e => errors.push(e.message));
    const calls = [];
    p.on('request', req => calls.push(new URL(req.url()).pathname));
    const pick = async (params, d) => {
      await p.goto(base + '#/pick?' + params);
      await p.locator(cell(d)).waitFor();
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360);
      assert.equal(await p.locator('.alm-cell[tabindex="0"]:enabled').count(), 1);
    };
    await pick('e=banjia&m=2027-01&d=2027-02-30', '2027-01-12');
    assert.match(await p.locator('.today-note').first().innerText(), /2027-02-30.*2027-01/);
    assert(!calls.some(u => /\/TodayView-[\w-]+\.js/.test(u)));
    assert.equal(await p.locator('.alm-jia-body').count(), 0);
    const summary = p.locator('details.alm-jia > summary');
    const name = p.locator('input[aria-label="这份资料叫什么"]') /* 复审 g2-67 */;
    await summary.click();
    await name.fill('测试草稿');
    await summary.click();
    await summary.click();
    assert.equal(await name.inputValue(), '测试草稿');
    assert.equal(await p.evaluate(() => localStorage.getItem('huangli.jia.v2')), null);
    console.log(engine.name(), '直达选日不取今日，错误提示准确，首次展开与草稿保留通过');

    await pick('m=2027-02&d=2027-01-15', '2027-02-01');
    assert.match(await p.locator('.today-note').first().innerText(), /2027-01-15.*2027-02/);
    await pick('m=1901-02', '1901-02-19');
    await p.waitForFunction(() => location.hash.includes('d=1901-02-19'));
    assert.equal(await p.locator('.alm-grid [tabindex="0"]').getAttribute('data-date'), '1901-02-19');
    assert(await p.locator('button[aria-label="上个月"]').isDisabled());
    await p.locator(cell('1901-02-19')).press('ArrowLeft');
    assert.equal(await p.evaluate(() => document.activeElement.dataset.date), '1901-02-19');
    await pick('m=2099-12&d=2099-12-31', '2099-12-31');
    assert(await p.locator('button[aria-label="下个月"]').isDisabled());
    await p.locator(cell('2099-12-31')).press('ArrowRight');
    assert.equal(await p.evaluate(() => document.activeElement.dataset.date), '2099-12-31');
    await pick('d=2028-02-29', '2028-02-29');
    await p.locator(cell('2028-02-29')).press('ArrowRight');
    await p.waitForFunction(() => document.activeElement?.dataset.date === '2028-03-01');
    await p.keyboard.press('ArrowLeft');
    await p.waitForFunction(() => document.activeElement?.dataset.date === '2028-02-29');
    console.log(engine.name(), '跨月冲突、最早与最晚日期、闰日键盘往返通过');
    await p.close();

    // 此处单测键盘触发的预载。用 2G 关闭首屏完成后的自动预载，避免等待测试代码时已经取完。
    // 4G 首屏顺序与自动预载由 pick-warm 单独检查。
    const q = await b.newPage(opts);
    await q.addInitScript(() => Object.defineProperty(navigator, 'connection', {
      configurable: true, value: { effectiveType: '2g', downlink: 0.08, saveData: false },
    }));
    q.on('pageerror', e => errors.push(e.message));
    const seen = [];
    q.on('request', req => seen.push(new URL(req.url()).pathname));
    await q.goto(base + '#/today?d=2027-01-05');
    await q.locator('.leaf-yiji').waitFor();
    assert(!seen.some(u => /\/PickView-[\w-]+\.js/.test(u)));
    const tab = q.locator('a[href="#/pick"]:visible').last();
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    await q.route('**/assets/PickView-*.js', async route => { await hold; await route.continue().catch(() => {}); });
    const requested = q.waitForRequest('**/assets/PickView-*.js');
    await tab.focus();
    await requested;
    await tab.press('Enter');
    try {
      await q.locator('.app-main > .alm-state[role="status"]').waitFor();
      assert(await q.locator('.app-foot').evaluate(el => el.getBoundingClientRect().top >= innerHeight), '等待选日分包时页脚不进入首屏');
    } finally {
      release();
    }
    await q.locator('.alm-cell[aria-current="date"]').waitFor();
    assert.equal(seen.filter(u => /\/PickView-[\w-]+\.js/.test(u)).length, 1);
    const inline = await q.locator('.alm-cell[aria-current="date"]').evaluate(cell =>
      !!window.__huangliInitialMonths?.[cell.dataset.date.slice(0, 7)]);
    assert.equal(seen.filter(u => /\/assets\/month-.*json$|\/api\/almanac\/month$/.test(u)).length, Number(!inline));
    await q.goBack();
    await q.locator('.leaf-yiji').waitFor();
    assert(q.url().includes('2027-01-05'));
    console.log(engine.name(), '今日定向加载、键盘预取去重、慢网页脚位置、返回指定日通过');
    await q.close();

    const r = await b.newPage(opts);
    let down = true;
    await r.route('**/assets/TodayView-*.js', route => down ? route.abort() : route.continue());
    await r.goto(base + '#/today?d=2027-01-05');
    const retry = r.locator('.alm-state[role=alert]').getByRole('button', { name: '重试' });
    await retry.waitFor();
    down = false;
    await retry.click();
    await r.locator('.leaf-yiji').waitFor();
    assert(r.url().includes('2027-01-05'));
    assert.deepEqual(errors, []);
    console.log(engine.name(), '今日模块断开重试通过');
  } finally { await b.close(); }
}

(async () => {
  for (const engine of [chromium, webkit]) await exercise(engine);
})().catch(e => { console.error(e); process.exitCode = 1; });
