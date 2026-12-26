// node e2e/billing-flow.cjs http://127.0.0.1:端口/ [截图目录]
// 仅在无商店密钥的本地 Vite 开发站模拟订单，不访问商店、登录服务或真实订单。
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const path = require('node:path');
const base = new URL(process.argv[2]);
if (base.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
const shots = process.argv[3];
const errors = [];
const sizes = [[320, 568, '超大', 'zh-CN'], [375, 812, '标准', 'zh-TW'], [430, 932, '大', 'zh-CN'], [844, 390, '特大', 'zh-HK']];
async function layout(p, label) {
  await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getComputedTiming().endTime !== Infinity).map(a => a.finished.catch(() => 0)))); // 箭头还在转时量不准
  const wide = await p.evaluate(() => [...document.querySelectorAll('html,.acct,.acct-body,.acct-me > :not(.acct-bar),.acct-plans,.acct-plan,.acct-help,.acct-who,.acct-actions,.acct-status')]
    .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [e.className, e.scrollWidth, e.clientWidth]));
  assert.deepEqual(wide, [], label + ' 横向溢出 ' + JSON.stringify(wide));
  assert.equal(await p.locator('.acct-actions button, .acct-help summary, .acct-plan').evaluateAll(nodes =>
    nodes.every(x => x.getBoundingClientRect().height >= 43.9)), true, label + ' 操作区太矮');
}
async function run(engine, browser, [width, height, size, locale]) {
  const label = [engine.name(), width, locale, size].join(' ');
  const p = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
    colorScheme: width === 375 ? 'dark' : 'light', serviceWorkers: 'block', locale, timezoneId: 'Asia/Hong_Kong' });
  p.setDefaultTimeout(16000);
  p.on('pageerror', e => errors.push([label, e.message]));
  let member = false;
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin !== base.origin) return r.abort();
    if (u.pathname === '/api/entitlement') return r.fulfill({ json: member
      ? { status: 'member', signedIn: true, plan: 'monthly', source: 'huangli', until: '2030-01-01T12:00:00Z' }
      : { status: 'free', signedIn: true } });
    return r.continue();
  });
  await p.addInitScript(size => {
    localStorage.setItem('huangli.dev-account', JSON.stringify({ id: 'qa6', name: '测试账号', phone: null,
      email: 'a-very-long-local-part-for-layout-recovery-1234567890@example.test', provider: 'email', avatar: null, anonymous: false }));
    localStorage.setItem('huangli.fs', size);
  }, size);
  await p.goto(base.origin + '/#/wode');
  await p.locator('.app-acct.is-in').waitFor();
  const account = p.locator('.mine-acct');
  await account.waitFor();
  await p.evaluate(async () => {
    const { purchaseProvider: shop } = await import(performance.getEntriesByType('resource').find(r => new URL(r.name).pathname === '/src/services/store.ts')?.name || '/src/services/store.ts');
    if (!shop.isTest) throw Error('非本地模拟商店');
    window.testOrders = [];
    window.testManage = 0;
    window.failOffers = true;
    Object.assign(shop, {
      isTest: false,
      offers: async () => {
        if (window.failOffers) throw Error('offline');
        return { 'huangli.member.monthly': { price: 'HK$28.00', trialDays: 0 }, 'huangli.member.yearly': { price: 'HK$238.00', trialDays: 7 } };
      },
      buy: async id => { window.testOrders.push(id); return { ok: true }; },
      restore: async () => true,
      manageable: async () => false,
      manage: async () => { window.testManage++; },
    });
  });
  await account.click();
  await p.locator('.acct-me').waitFor();
  const plans = p.locator('.acct-plan');
  const go = p.locator('.acct-bar .acct-primary');
  await go.filter({ hasText: /重新查[价價]/ }).waitFor();
  await p.evaluate(() => { window.failOffers = false; });
  await go.click();
  await p.locator('.acct-plan-price').filter({ hasText: 'HK$238.00' }).waitFor();
  assert.doesNotMatch(await p.locator('.acct-me').innerText(), /按美元扣款/);
  await layout(p, label);
  await plans.first().scrollIntoViewIfNeeded();
  if (shots && width === 375) await p.screenshot({ path: path.join(shots, 'qa6-' + engine.name() + '-plans.png') });
  await plans.last().click();
  assert.match(await p.locator('.acct-bar').innerText(), /[开開]通[当當]天按 HK\$28\.00.{0,5}月/);
  await go.click();
  await p.locator('.acct-pending').waitFor();
  assert.equal(await plans.count(), 0);
  await layout(p, label);
  await p.locator('.acct-x').click();
  await account.click();
  await p.locator('.acct-pending').waitFor();
  await p.locator('.acct-actions button').nth(1).click();
  assert.equal(await p.evaluate(() => window.testManage), 1);
  member = true;
  await p.locator('.acct-actions button').first().click();
  await p.locator('.acct-status.is-member').waitFor();
  await p.locator('.acct-help summary').click();
  const links = await p.locator('.acct-help a').evaluateAll(a => a.map(e => e.getAttribute('href')));
  assert(links.some(h => h.startsWith('mailto:support@wengualabs.com?subject=')));
  assert(links.includes('https://reportaproblem.apple.com/'));
  assert(links.includes('https://wengualabs.com/terms#refund'));
  await p.locator('.acct-help summary').focus();
  await p.keyboard.press('Tab');
  assert(await p.evaluate(() => !!document.activeElement.closest('.acct-help a')), label + ' 键盘焦点');
  await p.keyboard.press('Shift+Tab');
  assert(await p.evaluate(() => document.activeElement.matches('.acct-help summary')), label + ' 反向焦点');
  await layout(p, label);
  await p.locator('.acct-help').scrollIntoViewIfNeeded();
  if (shots && [320, 430].includes(width)) await p.screenshot({ path: path.join(shots, 'qa6-' + engine.name() + '-help-' + width + '.png') });
  member = false;
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  await p.locator('.acct-status.is-free').waitFor();
  await p.locator('.acct-plan:enabled').first().waitFor();
  assert.deepEqual(await p.evaluate(() => window.testOrders), ['huangli.member.monthly']);
  await p.keyboard.press('Escape');
  await p.locator('.acct').waitFor({ state: 'detached' });
  assert(await account.evaluate(e => document.activeElement === e), label + ' 关闭后焦点');
  await p.close();
  console.log(label, '查价重试、待确认、管理、恢复、退款说明、撤销、键盘与排版通过');
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { for (const config of sizes) await run(engine, browser, config); }
    finally { await browser.close(); }
  }
  assert.deepEqual(errors, []);
})().catch(err => { console.error(err); process.exitCode = 1; });
