// node e2e/pick-self.cjs http://127.0.0.1:53267/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, width, engaged) {
  const p = await browser.newPage({
    viewport: { width, height: 844 }, locale: 'zh-CN', serviceWorkers: 'block',
    colorScheme: engaged ? 'dark' : 'light', reducedMotion: 'reduce',
  });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(engaged => {
    if (localStorage.getItem('huangli.jia.v2')) return;
    localStorage.setItem('huangli.fs', '超大');
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{
      name: '我们家', birth: '1988-03-09', nvBirth: '1992-02-29', engaged, lead: '丈夫', shan: '子',
      nanName: '家里的大哥哥', nvName: '姐姐',
    }] }));
  }, engaged);
  await p.goto(base.href + '#/pick?e=banjia&m=2027-01');
  const panel = p.locator('details.alm-jia').first();
  const group = panel.getByRole('group', { name: '拿手机的是我' });
  const open = async () => {
    await panel.waitFor();
    if (!(await panel.evaluate(el => el.open))) await panel.locator('summary').first().press('Enter');
    await group.waitFor({ timeout: 6000 });
  };
  await open();
  const inputs = group.getByRole('button');
  const on = async (b) => (await b.getAttribute('aria-pressed')) === 'true';
  assert.equal(await inputs.count(), 2);
  for (const label of await inputs.all()) {
    const box = await label.boundingBox();
    assert(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
  }
  await inputs.first().click();
  assert(await on(inputs.first()));
  // 保存或刷新后「放弃修改」会消失，须在修改中检查三颗按钮及提示。
  const bar = panel.locator('.alm-jia-bar').first();
  await bar.getByRole('button', { name: '放弃修改' }).waitFor();
  assert.equal(await bar.locator('button').count(), 3);
  for (const part of await bar.locator('button, span').all()) {
    const box = await part.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= width, '编辑我家时保存条越出屏幕');
    if (await part.evaluate(el => el.tagName === 'BUTTON')) {
      assert(box.height >= 44);
      assert.equal(await part.evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects().length; }), 1, '按钮文字不拆行');
    }
    assert(await part.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1));
  }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  await inputs.last().press('Space');
  assert(!(await on(inputs.first())) && await on(inputs.last()));
  if (process.env.HL_SELF_SHOT) await group.screenshot({ path: process.env.HL_SELF_SHOT + width + '.png' });
  const save = async expected => {
    await panel.locator('.alm-jia-save .alm-jia-ok').first().press('Enter', { timeout: 6000 });
    await p.waitForFunction(x => (JSON.parse(localStorage.getItem('huangli.jia.v2')).sets[0].self || '') === x, expected, { timeout: 5000 });
    await p.reload();
    await open();
  };
  await save('女');
  assert(await on(inputs.last()));
  await inputs.last().press('Space');
  await save('');
  assert.equal(await group.locator('input:checked').count(), 0);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), width, engaged ? '准备结婚' : '已婚', '点按、键盘互斥、保存、取消及重开通过');
  await p.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      await check(browser, 280, true);
      await check(browser, 320, false);
      await check(browser, 402, true);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
