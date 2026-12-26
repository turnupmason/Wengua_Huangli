// 官网构建 + 本地免费 API。node e2e/pick-stable.cjs http://127.0.0.1:53083/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

const YEAR = new Date().getFullYear() + 1;
async function check(browser, width, event = 'banjia') {
  const p = await browser.newPage({
    viewport: { width, height: 820 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block',
  });
  const errors = [], files = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => files.push(new URL(r.url()).pathname));
  // 用今天的日子（接口不答过去的日期），看明年 1 月。
  await p.clock.setFixedTime(new Date());
  const url = base.href + '#/pick?e=' + event + `&m=${YEAR}-01`;
  const gate = async (glob) => {
    let release;
    const ready = new Promise(r => { release = r; });
    await p.route(glob, async route => { await ready; await route.continue(); });
    return release;
  };
  const confirm = await gate('**/api/entitlement*');
  const results = await gate('**/api/almanac/teaser*');
  const account = await gate('**/assets/AccountSheet-*.js');
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    const first = p.locator(`.alm-cell[data-date="${YEAR}-01-01"]`);
    await first.waitFor();
    const top = () => first.evaluate(el => el.getBoundingClientRect().top + scrollY);
    const positions = [await top()];
    assert.equal(await first.locator('.alm-hol').count(), 1);
    confirm();
    const noKid = event === 'manyue'; // 没填孩子生日，没有哪天可看：先问生日，不摆等待卡
    await (noKid ? p.waitForTimeout(800) : p.locator('.alm-teaser.is-waiting').filter({ hasText: '正在查' }).waitFor());
    positions.push(await top());
    results();
    await (noKid ? p.waitForTimeout(800) : p.locator('.alm-teaser:not(.is-waiting)').waitFor());
    await p.evaluate(() => document.fonts.ready);
    positions.push(await top());
    assert(Math.max(...positions) - Math.min(...positions) < 1, JSON.stringify({ event, width, positions }));
    assert(!files.some(f => f.includes('/AccountSheet-')));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    if (event !== 'banjia') {
      console.log(browser.browserType().name(), width, event, positions, '长预告通过');
      return;
    }
    // 表单分包还在路上时能退出，迟到的模块不能把用户拉回登录框。
    await p.locator('.app-acct:visible').first().click();
    const login = p.locator('.mine-acct');
    await login.click();
    await p.locator('.acct[role="dialog"]').waitFor();
    await p.keyboard.press('Escape');
    await p.locator('.acct').waitFor({ state: 'detached' });
    account();
    await p.waitForFunction(() => !history.state?.acctSheet);
    assert.equal(await login.evaluate(el => document.activeElement === el), true);
    await login.click();
    await p.locator('.acct-body input, .acct-body .acct-note').first().waitFor({ state: 'attached' });
    await p.locator('.acct-x').click();
    await p.locator('.acct').waitFor({ state: 'detached' });
    assert.equal(new URL(p.url()).hash, '#/wode');
    await p.goBack();
    await p.waitForFunction(() => location.hash.includes('e=banjia'));
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, positions, '日历稳定、账号等待及重开通过');
  } finally {
    confirm(); results(); account();
    await p.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [320, 375, 390, 844, 1280]) await check(browser, width);
      for (const width of [280, 320, 375, 390, 844, 1280]) await check(browser, width, 'anzang');
      await check(browser, 375, 'manyue');
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
