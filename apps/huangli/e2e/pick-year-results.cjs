// 本地会员 API。全年模块应与数据并行启动，失败后不必离开当前月份。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1','localhost'].includes(base.hostname)) throw Error('只用本地会员 API');

async function check(engine) {
  const b = await engine.launch();
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  try {
    const p = await b.newPage({ serviceWorkers:'block', viewport:{width:320,height:680},
      locale:'zh-CN', timezoneId:'Asia/Shanghai', reducedMotion:'reduce' });
    await p.clock.setFixedTime(new Date('2027-01-02T06:00:00Z'));
    const errors = [];
    let modules = 0, calls = 0;
    p.on('pageerror', err => errors.push(err.message));
    await p.route(/\/YearResults-[\w-]+\.js$/, async r => {
      modules++;
      await hold;
      await r.continue().catch(() => {});
    });
    await p.route('**/api/almanac', async r => {
      if (r.request().postDataJSON()?.kind === 'year' && ++calls === 1)
        return r.fulfill({status:503, json:{error:'unavailable'}});
      await r.continue();
    });
    await p.goto(base + '#/pick?e=kaiye&m=2027-01');
    const year = p.locator('details.alm-year');
    const summary = year.locator('summary').first();
    await summary.waitFor();
    assert.equal(modules, 0);
    assert.equal(calls, 0);
    await summary.press('Enter');
    const retry = year.getByRole('button', {name:'重试'});
    await retry.waitFor();
    assert.equal(modules, 1);
    const weekend = year.locator('.alm-year-wk button');
    await weekend.press('Enter');
    assert.equal(await weekend.getAttribute('aria-pressed'), 'true');
    await retry.click();
    await year.getByText('正在打开全年列表', {exact:false}).waitFor({timeout:45000});
    await summary.press('Enter');
    release();
    await summary.press('Enter');
    await year.locator('h3').first().waitFor();
    assert.equal(await weekend.getAttribute('aria-pressed'), 'true');
    assert.equal(modules, 1);
    assert.equal(calls, 2);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    await year.locator('li button').first().click();
    await p.locator('.alm-cell[aria-pressed=true]').first().waitFor();
    assert.deepEqual(errors, []);
    console.log(engine.name(), '展开前零请求，503、筛选、重试、收起重开、选择日期通过');
  } finally { release(); await b.close(); }
}
(async () => { for(const e of [chromium, webkit]) await check(e); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
