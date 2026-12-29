// 会员表单样式不参与首次月历下载。样式挂起时仍可关闭，重开后复用同一份资源。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅用本地官网构建');
async function check(engine) {
  const b = await engine.launch();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    const p = await b.newPage({ serviceWorkers: 'block', locale: 'zh-TW', colorScheme: 'dark', viewport: { width: 320, height: 690 } });
    await p.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
    const errors = [];
    let css = 0;
    p.on('pageerror', e => errors.push(e.message));
    await p.route(/\/AccountSheet-[\w-]+\.css$/, async r => {
      css++;
      await gate;
      await r.continue().catch(() => {});
    });
    await p.goto(base + '#/pick?m=2027-01&d=2027-01-15');
    const chosen = p.locator('[data-date="2027-01-15"][aria-pressed=true]');
    await chosen.waitFor();
    assert.equal(css, 0);
    // 账号按钮在「我的」页；从选日子就地打开（会员锁、开通按钮）走同一个事件
    // 日历画出来时 App 可能还没开始听（合成事件不像真点击会先跑完挂载），没打开就再发
    const open = () => p.waitForFunction(() => document.querySelector('.acct') || (window.dispatchEvent(new CustomEvent('huangli:open-account', { detail: 'account' })), null));
    const close = p.locator('.acct-x');
    const ready = p.waitForRequest(/\/AccountSheet-[\w-]+\.css$/);
    await open();
    await ready;
    await close.waitFor();
    assert.equal(await p.locator('.acct').evaluate(el => el.clientWidth <= innerWidth), true);
    await p.keyboard.press('Escape');
    await close.waitFor({state:'detached'});
    await chosen.waitFor();
    release();
    await open();
    await p.locator('.acct-form,.acct-social,.acct-email-link').first().waitFor({state:'attached'});
    const overflow = await p.locator('.acct-body').evaluate(el => el.scrollWidth - el.clientWidth);
    assert(overflow <= 1, '账号面板超宽 ' + overflow);
    await close.click();
    await chosen.waitFor();
    assert.equal(css, 1);
    assert.deepEqual(errors, []);
    console.log(engine.name(), '表单样式延迟、键盘关闭、重开、宽度、日期保留通过');
  } finally { release(); await b.close(); }
}
(async () => { for (const e of [chromium,webkit]) await check(e); })().catch(e => { console.error(e); process.exitCode = 1; });
