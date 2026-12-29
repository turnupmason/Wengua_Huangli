// node e2e/join-recovery.cjs http://127.0.0.1:端口/
// 仅限无账号密钥、HUANGLI_DEV_ENTITLEMENT=free 的本地开发服务器。
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = new URL(process.argv[2]);
if (base.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
async function guest(engine, browser, plan, width) {
  const p = await browser.newPage({ viewport: { width, height: 730 }, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const errors = [];
  p.on('pageerror', err => errors.push(err.message));
  await p.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  p.setDefaultTimeout(13000);
  await p.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
  await p.goto(base.origin + '/#/today?d=2027-01-05&join=1&plan=' + plan);
  await p.locator('.acct-pitch').waitFor();
  const label = plan === 'month' ? '月度会员' : '年度会员';
  assert((await p.locator('.acct-plan[aria-pressed=true]').innerText()).includes(label));
  assert.equal(await p.locator('.acct-folds .acct-fine a').getAttribute('href'), 'https://wengualabs.com/terms#refund');
  await p.locator('.acct-bar .acct-primary').click();
  await p.locator('.acct-dev').waitFor();
  const submit = p.locator('.acct-form button[type=submit]');
  const note = p.locator('.acct-form [role=alert]');
  const email = p.locator('#acct-email');
  await email.fill('wrong');
  await submit.click();
  await note.waitFor();
  await p.locator('.acct-alt button').last().click();
  const password = p.locator('#acct-pw');
  assert.equal(await password.getAttribute('type'), 'password');
  await p.locator('.acct-pw button').click();
  assert.equal(await password.getAttribute('type'), 'text');
  await p.locator('.acct-email-link').click();
  await email.fill('qa6@example.test');
  await submit.click();
  const code = p.locator('#acct-code');
  await code.waitFor();
  assert(await email.isDisabled());
  assert(await p.locator('.acct-form .acct-row button').first().isDisabled());
  await code.fill('a12-34');
  assert.equal(await code.inputValue(), '1234');
  await submit.click();
  assert.match(await note.innerText(), /六位/);
  await code.fill('123456');
  await submit.click();
  await p.locator('.acct-form [role=alert]').filter({ hasText: '不对或已过期' }).waitFor();
  assert(await p.locator('.acct-body').evaluate(e => e.scrollWidth <= e.clientWidth + 1), '验证码表单溢出');
  await code.fill('000000');
  await submit.click();
  const selected = p.locator('.acct-plan[aria-pressed=true]');
  await selected.waitFor();
  assert((await selected.innerText()).includes(label));
  assert.equal(await p.locator('.acct-plan[aria-pressed=true]').count(), 1);
  await p.locator('.acct-x').click();
  await p.locator('.acct').waitFor({ state: 'detached' });
  assert.equal(new URL(p.url()).hash, '#/today?d=2027-01-05');
  await p.locator('.leaf-yiji').waitFor();
  await p.locator('.app-acct.is-in').click();
  await p.locator('.mine-acct').click();
  await p.locator('.acct-me').waitFor();
  assert((await selected.innerText()).includes('年度会员')); // 没从官网带档位来的，先选着年度
  await p.goBack();
  await p.locator('.acct').waitFor({ state: 'detached' });
  assert.equal(new URL(p.url()).hash, '#/wode');
  await p.goBack();
  await p.locator('.leaf-yiji').waitFor();
  assert.equal(new URL(p.url()).hash, '#/today?d=2027-01-05');
  assert.deepEqual(errors, []);
  console.log(engine.name(), width, label, '登录校验、重发倒计时、套餐保留、关闭和后退保留日期通过');
  await p.close();
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      await guest(engine, browser, 'month', 320);
      await guest(engine, browser, 'year', 390);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
