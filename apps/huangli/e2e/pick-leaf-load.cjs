// 本机生产构建：专题不取日签，选中后只取一次。请求挂起也能继续换日，迟到响应不回滚日期。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const leaf = /\/AlmanacLeaf-[\w-]+\.js$/;
const topic = base + '#/pick?e=banjia&m=2027-01';
const day = d => '.alm-cell[data-date="2027-01-' + d + '"]';
async function openYiJi(p) {
  await p.waitForFunction(() => document.querySelector('#root .app') && !document.getElementById('first')); // 预画的那张先摆着，等真页面接过去再数
  const list = p.locator('.leaf-yiji').first();
  await list.waitFor({ state: 'attached' });
  // 手机专题会收起「通用宜忌」，从真实的标题用回车展开。
  const collapsed = list.locator('xpath=ancestor::details[not(@open)][1]/summary');
  if (await collapsed.count()) await collapsed.press('Enter');
  await list.waitFor();
}
async function check(engine) {
  const b = await engine.launch();
  const options = { serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Shanghai', viewport: { width: 320, height: 700 } };
  const errors = [];
  try {
    const p = await b.newPage(options);
    p.on('pageerror', e => errors.push(e.message));
    let resume, reads = 0;
    const hold = new Promise(resolve => { resume = resolve; });
    await p.route(leaf, async route => {
      reads++;
      await hold;
      await route.continue().catch(() => {});
    });
    // 固定在预告自动选日之前，避免响应快时默认日期已触发日签。
    let confirm;
    const waitForSelection = new Promise(resolve => { confirm = resolve; });
    await p.route('**/api/entitlement', async route => {
      await waitForSelection;
      await route.continue().catch(() => {});
    });
    await p.goto(topic);
    await p.locator(day(15)).waitFor();
    assert.equal(reads, 0);
    assert.equal(await p.locator('link[href*="AlmanacLeaf-"]').count(), 0);
    await p.locator(day(15)).press('Enter');
    confirm();
    await p.locator('.alm-side').getByText('正在打开日签', { exact: false }).waitFor();
    await p.locator(day(16)).press('Enter');
    await p.locator(day(16) + '[aria-pressed=true]').waitFor();
    resume();
    await openYiJi(p);
    assert.equal(await p.locator('.alm-side .leaf-day').first().innerText(), '16');
    assert.equal(reads, 1);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    await p.close();
    console.log(engine.name(), '专题首屏不取日签，挂起期间键盘换日，单次响应展示新日期');
    for (const hash of ['#/pick', '#/pick?m=2027-01&d=2027-01-16', '#/pick?e=banjia&d=2027-01-16', '#/today']) {
      const q = await b.newPage(options);
      q.on('pageerror', e => errors.push(e.message));
      let count = 0;
      q.on('request', r => { if (leaf.test(r.url())) count++; });
      await q.goto(base + hash);
      await openYiJi(q);
      assert.ok(await q.locator('link[rel=modulepreload][href*="AlmanacLeaf-"]').count()); // 预画的那版，页首提示和 Vite 各挂一个，请求仍只一次（下一行）
      assert.equal(count, 1, hash);
      if (hash.includes('d=')) assert.equal(await q.locator('.leaf-day').first().innerText(), '16');
      assert.equal(await q.evaluate(() => document.documentElement.scrollWidth), 320);
      console.log(engine.name(), hash, '日签已并行预载，实际请求一次');
      await q.close();
    }
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
