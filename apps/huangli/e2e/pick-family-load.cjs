// node e2e/pick-family-load.cjs http://127.0.0.1:端口/huangli/app/ （本地官网构建）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地检查');
const options = { viewport: { width: 320, height: 760 }, locale: 'zh-CN', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block' };
const family = /\/assets\/JiaCard-[\w-]+\.js$/;
const pick = base + '#/pick?e=banjia&m=2027-01';
const summary = 'details.alm-jia > summary';

async function check(engine) {
  const b = await engine.launch();
  const errors = [];
  async function page() {
    const p = await b.newPage(options);
    p.setDefaultTimeout(15000);
    p.on('pageerror', e => errors.push(e.message));
    return p;
  }
  try {
    const p = await page();
    let release, requests = 0;
    const gate = new Promise(done => { release = done; });
    await p.route(family, async route => { requests++; await gate; await route.continue(); });
    await p.goto(pick);
    await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    assert.equal(requests, 0);
    const title = p.locator(summary);
    await title.focus();
    const request = p.waitForRequest(family);
    await title.press('Enter');
    await request;
    await p.locator('.alm-jia[open] [role=status]').filter({ hasText: '正在打开' }).waitFor();
    await title.press('Space');
    await p.locator('.alm-jia:not([open])').waitFor();
    const loaded = p.waitForResponse(family);
    release();
    await loaded;
    const date = p.locator('.alm-cell[data-date="2027-01-15"]');
    await date.click();
    await p.locator('.alm-side .alm-basis').waitFor();
    assert.equal(await p.locator('.alm-jia[open]').count(), 0, '迟到的表单不能抢焦点或自行展开');
    await title.focus();
    await title.press('Enter');
    const birthday = p.locator('.alm-jia-body input[type=date]').first();
    await birthday.waitFor();
    assert(await title.evaluate(el => el === document.activeElement));
    await birthday.fill('1992-02-29');
    await title.click();
    await title.click();
    assert.equal(await birthday.inputValue(), '1992-02-29');
    assert.equal(requests, 1);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    assert.match(p.url(), /d=2027-01-15/);
    await p.close();

    const saved = await page();
    await saved.addInitScript(() => localStorage.setItem('huangli.jia.v2', JSON.stringify({
      cur: 0, sets: [{ name: '甲家', birth: '1988-03-09' }, { name: '乙家', birth: '1992-02-29' }],
    })));
    await saved.goto(pick);
    await saved.locator(summary).filter({ hasText: '甲家' }).waitFor();
    assert.equal(await saved.locator('link[rel=modulepreload][href*="JiaCard-"]').count(), 1);
    await saved.getByRole('button', {name: '乙家', exact: true}).click();
    await saved.locator(summary).filter({ hasText: '乙家' }).waitFor();
    await saved.locator(summary).click();
    assert.equal(await saved.locator('.alm-jia-body input[type=date]').first().inputValue(), '1992-02-29');
    await saved.close();

    const q = await page();
    let count = 0;
    q.on('request', r => { if (family.test(r.url())) count++; });
    await q.goto(base + '#/pick?e=anzang&m=2027-01');
    await q.locator('.alm-grid .alm-cell:enabled').first().waitFor();
    assert.equal(count, 0);
    const fold = q.locator('.alm-zang-fen > summary');
    await fold.click();
    const input = q.locator('.alm-zang-fen input[type=date]').first();
    await input.fill('1940-02-29');
    await fold.click();
    await fold.click();
    assert.equal(await input.inputValue(), '1940-02-29');
    assert.equal(count, 1);
    await q.close();
    assert.deepEqual(errors, []);
    console.log(engine.name(), '按需取表单、慢网收起、键盘焦点、生日草稿、恢复及切套、安葬生日通过');
  } finally { await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })().catch(e => { console.error(e); process.exitCode = 1; });
