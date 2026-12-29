// 临时浏览器内的虚构资料。开发服务器用会员模式，两个引擎各自下载、在对方的空设备恢复。
// node e2e/backup-recovery.cjs http://127.0.0.1:52785
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
const family = { cur: 1, sets: [{ name: '甲家', birth: '1992-02-29' }, { name: '乙家', birth: '1988-03-09', nvBirth: '1990-04-11', self: '女' }] };
const seed = { 'huangli.jia.v2': family, 'huangli.wang': '1940-02-29', 'huangli.fen': '午' };
const client = '换机测试（虚构）';
const errors = [];
async function device(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  p.on('pageerror', e => { if (!/access control checks/.test(e.message)) errors.push(e.message); });
  p.setDefaultTimeout(15000);
  await p.goto(base.origin + '/#/today');
  return p;
}
async function backupPanel(p) {
  await p.goto(base.origin + '/#/pick?e=banjia&m=2027-01');
  const j = p.locator('details.alm-jia').first();
  await j.waitFor();
  if (!(await j.evaluate(e => e.open))) await j.locator(':scope > summary').click();
  const panel = j.locator('.alm-jia-fine').filter({ has: p.locator('input[type=file]') }).last();
  await panel.locator(':scope > summary').click();
  await panel.locator('input[type=file]').waitFor();
  return panel;
}
async function download(p, name) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name }).click()]);
  assert.match(d.suggestedFilename(), /\.json$/);
  return { name: d.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await d.path()) };
}
async function transfer(sender, receiver) {
  const p = await device(sender);
  await p.evaluate(s => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), seed);
  await p.reload();
  await backupPanel(p);
  const home = await download(p, '导出我家资料');
  assert.equal(JSON.parse(home.buffer).cur, 1);
  await p.goto(base.origin + '/#/pro');
  await p.getByText('新建：婚嫁日课').first().click();
  const ask = p.getByRole('button', { name: '替客户出单' });
  if (await ask.count()) await ask.first().click(); await p.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
  await p.locator('.pro-form label', { hasText: /写给谁|客户称呼/ }).locator('input:not([type=checkbox])').first().fill(client);
  await p.waitForFunction(c => localStorage.getItem('huangli.pro.v1')?.includes(c), client);
  await p.locator('button.pro-back').first().click();
  const pro = await download(p, /^导出全部/);
  await p.close();
  const q = await device(receiver);
  const panel = await backupPanel(q);
  const input = panel.locator('input[type=file]');
  await input.setInputFiles(pro);
  await panel.getByText(/没有可导入/).waitFor();
  assert.equal(await q.evaluate(() => localStorage.getItem('huangli.jia.v2')), null);
  await input.setInputFiles(home);
  await q.waitForFunction(() => localStorage.getItem('huangli.fen') !== null);
  await q.reload();
  assert.deepEqual(await q.evaluate(keys => Object.fromEntries(keys.map(k => [k, JSON.parse(localStorage.getItem(k))])), Object.keys(seed)), seed);
  const again = await backupPanel(q);
  await again.locator('input[type=file]').setInputFiles(home);
  await again.getByText(/没有重复加/).waitFor();
  assert.deepEqual(await q.evaluate(() => JSON.parse(localStorage.getItem('huangli.jia.v2'))), family);
  await q.goto(base.origin + '/#/pro');
  await q.locator('.pro-io input[type=file]').setInputFiles(pro);
  const confirm = q.getByRole('button', { name: /确认导入\s*1\s*份/ });
  await confirm.waitFor();
  assert.equal(await q.evaluate(() => localStorage.getItem('huangli.pro.v1')), null);
  await confirm.click();
  await q.waitForFunction(c => localStorage.getItem('huangli.pro.v1')?.includes(c), client);
  await q.reload();
  await q.locator('.pro-io input[type=file]').setInputFiles(pro);
  await q.locator('.pro-import').getByText(/重复\s*1\s*份/).waitFor();
  assert.equal(await q.evaluate(() => JSON.parse(localStorage.getItem('huangli.pro.v1')).length), 1);
  await q.close();
  console.log(sender.browserType().name(), '→', receiver.browserType().name(), '家庭、丧事和委托恢复、错文件与去重通过');
}
(async () => {
  const a = await chromium.launch();
  const b = await webkit.launch();
  try {
    await transfer(a, b);
    await transfer(b, a);
    assert.deepEqual(errors, []);
  } finally {
    await Promise.all([a.close(), b.close()]);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
