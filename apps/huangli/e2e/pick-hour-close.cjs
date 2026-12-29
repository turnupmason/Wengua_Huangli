// 本地会员环境。逐时说明翻到最后一项后，鼠标和键盘都能收起并回到开关。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');

async function check(browser, width) {
  const p = await browser.newPage({ locale: width < 390 ? 'zh-TW' : 'zh-CN',
    viewport: { width, height: 780 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  try {
    await p.addInitScript(() => {
      localStorage.setItem('huangli.fs', '超大');
      localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', shan: '子' }));
    });
    await p.goto(base.href + '#/pick?e=banjia&m=2027-01');
    const toggle = p.locator('.alm-hwhy').first();
    const panel = p.locator('.alm-hwhy-body').first();
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-controls'), await panel.getAttribute('id'));
    for (const method of ['escape', 'button']) {
      await toggle.press('Enter');
      await panel.waitFor();
      const close = panel.locator(':scope > button.fold-end');
      await close.evaluate(el => el.scrollIntoView({ block: 'center' }));
      assert((await close.boundingBox()).height >= 44);
      if (method === 'button') await close.click();
      else {
        await close.focus();
        await p.keyboard.press('Escape');
      }
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert(await toggle.evaluate(el => {
        const r = el.getBoundingClientRect();
        return document.activeElement === el && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }));
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, '底部收起、Escape、焦点可见和宽度通过');
  } finally { await p.close(); }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { for (const width of [320, 390, 1280]) await check(browser, width); }
    finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
