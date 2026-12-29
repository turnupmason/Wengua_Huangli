// 本地官网构建与模拟会员 API。只拦截全年结果，月历及后续重试走真实计算。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function run(engine) {
  const b = await engine.launch();
  let release;
  const wait = new Promise(done => { release = done; });
  try {
    const p = await b.newPage({ serviceWorkers: 'block', viewport: { width: 320, height: 740 }, locale: 'zh-CN', timezoneId: 'Asia/Tokyo' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-11T01:00:00Z'));
    await p.addInitScript(() => localStorage.setItem('huangli.fen', JSON.stringify('子')));
    const years = [];
    await p.route('**/api/almanac', async r => {
      const body = r.request().postDataJSON();
      if (body?.kind !== 'year') return r.continue();
      years.push(body.month);
      if (years.length > 2) return r.continue(); // 网关一类的错，页面自己先补试一次：连断两次才出「重试」
      await wait;
      return r.fulfill({ status: 503, body: '' });
    });
    await p.goto(base.href + '#/pick?e=anzang&m=2026-12', { waitUntil: 'domcontentloaded' });
    const main = p.locator('.app-main');
    await p.getByText('正在查后续日期', { exact: false }).first().waitFor();
    const premature = /往后 12 个月也没有|丧事不能久等|最早要到/;
    assert.doesNotMatch(await main.innerText(), premature);
    release();
    const retry = p.locator('[role="alert"]').filter({ hasText: '后续日期查询失败' }).getByRole('button', { name: '重试' });
    await retry.waitFor();
    assert.doesNotMatch(await main.innerText(), premature);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    await retry.click();
    const advice = p.locator('.alm-teaser-sang').filter({ hasText: '丧事不能久等' });
    await advice.waitFor();
    // 12 个月内无候选仍会继续向后查。提示中的「那时」必须有可点的最早日期。
    await main.getByRole('button', { name: /最早要到20(27|28|29)年/ }).first().waitFor();
    assert.match(await advice.innerText(), /到那时前后再下葬/);
    const [start, , retryMonth, following] = years;
    assert.equal(years.length, 4);
    assert.equal(retryMonth, start);
    assert.equal(following, String(Number(start.slice(0, 4)) + 1) + start.slice(4));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    assert.deepEqual(errors, []);
    console.log(engine.name(), '全年数据等待、503、重试成功、暂厝提示及窄屏宽度通过');
  } finally { release(); await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await run(engine); })().catch(e => { console.error(e); process.exitCode = 1; });
