/**
 * 日课单里的安灶 ↔ 推算「安灶方位」（第三十批，2026-12-24）：灶口朝向按立春换年，两边要说同一年、同一向。
 * 装修入伙日课（家用，只留安灶）：安灶自己定在立春前（2027-01-20）→ 定稿 → 单子印「丙午年安灶：灶口朝西」，「安灶方位」默认 2026 年、朝西；
 * 改到立春后（2027-02-20）再定稿 → 单子印「丁未年安灶：灶口朝南」，「安灶方位」默认 2027 年、朝南；
 * 第 1 版重印一字不差，钟拨过立春再印也一字不差（定稿存的是快照，不重算）。
 * node e2e/pro-anzao.cjs <会员地址> [输出目录]    钟是假的（2026-12-24 10:05）。不对退出码 1。
 */
const { webkit } = require('playwright'); const fs = require('fs'); const { open } = require('./screens.cjs');
const [,, BASE, OUT = '.'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };
const settle = async (page, n = 10) => { for (let i = 0; i < n; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); } };
(async () => {
  const b = await webkit.launch();
  const { page, ctx, errs } = await open(b, BASE, { name: 'pro', hash: '#/pro', ls: {}, at: '2026-12-24T10:05' });
  await page.getByText('新建：装修入伙日课').first().click(); await settle(page, 3);
  await page.getByRole('button', { name: '自己家用' }).last().click(); await settle(page, 8);
  for (const t of ['装修开工', '安门（装大门）', '入宅（入伙）', '安床']) { await page.getByRole('checkbox', { name: t, exact: true }).uncheck(); await settle(page, 2); }
  await page.locator('.pro-more').evaluate((d) => { d.open = true; });
  await page.getByRole('group', { name: /大门朝/ }).getByRole('button', { name: '南', exact: true }).click();
  const box = (l) => page.locator('.pro-page label', { hasText: l }).locator('.zh-in input').first(); // 日期框：没点进去时盖着中文，照手打的填
  const day = async (d) => { const re = page.getByRole('button', { name: '改一下', exact: true }); if (await re.count()) { await re.first().click(); await settle(page); } /* 定过稿的收成一行 */ const chg = page.getByRole('button', { name: '换一天', exact: true }); if (await chg.count()) { await chg.first().click(); await settle(page); } /* 定了就收起，先摊开 */ await box('自己定日期').fill(d); await box('自己定日期').press('Enter'); await settle(page, 14); };
  const final = async () => { for (const c of await page.locator('label.pro-sure input').all()) await c.check(); await settle(page, 3); await page.locator('#pro-review .pro-final').click(); await settle(page, 10); };
  const ke = async () => { await page.goto(`${BASE}/${keHash}`); await settle(page, 12); };
  const sheet = async (ver, name) => {
    await page.locator('.pro-versions li', { hasText: `第 ${ver} 版` }).getByRole('button', { name: '日课单', exact: true }).click(); await settle(page, 10);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    return page.locator('.print-sheet').first().innerText();
  };
  const tool = async (name) => {
    await page.goto(`${BASE}/#/tuisuan/anzao`); await settle(page, 10);
    const year = await page.getByRole('textbox', { name: '哪一年安灶', exact: true }).inputValue(), hint = await page.locator('label', { hasText: '哪一年安灶' }).locator('small').first().innerText();
    await page.getByRole('button', { name: '看灶位', exact: true }).click(); await settle(page, 12);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    return { year, hint, head: (await page.locator('.dj-ans-head').first().innerText()).replace(/\n/g, '') };
  };
  await day('2027-01-20'); await final();
  const keHash = await page.evaluate(() => location.hash);
  const v1 = await sheet(1, '日课单-安灶-立春前');
  assert(v1.includes('丙午年安灶：灶口朝西，灶背靠东'), '安灶定在 2027-01-20（立春前）：单子印「丙午年安灶：灶口朝西，灶背靠东」');
  const t1 = await tool('安灶方位-立春前');
  assert(t1.year === '2026' && /还没到立春，按 ?2026 ?年看/.test(t1.hint) && t1.head.startsWith('2026年安灶：灶口朝西'), `「安灶方位」默认 2026 年、朝西，提示说了为什么：${t1.hint}`);
  await ke(); await day('2027-02-20'); await final();
  const v2 = await sheet(2, '日课单-安灶-立春后');
  assert(v2.includes('丁未年安灶：灶口朝南，灶背靠北'), '改到 2027-02-20（立春后）定稿第 2 版：单子印「丁未年安灶：灶口朝南，灶背靠北」');
  const t2 = await tool('安灶方位-立春后');
  assert(t2.year === '2027' && t2.head.startsWith('2027年安灶：灶口朝南'), `「安灶方位」默认 2027 年、朝南：${t2.hint}`);
  await ke();
  assert((await sheet(1, '日课单-旧版重印')) === v1, '第 1 版重印和当时一字不差');
  await page.clock.setSystemTime(new Date('2027-03-01T10:05:00+08:00')); await ke();
  assert((await sheet(1, '日课单-旧版过了立春重印')) === v1, '钟拨到 2027-03-01（过了立春）再印第 1 版，一字不差');
  assert(errs.length === 0, `页面没有报错${errs.length ? '：' + errs.join('；') : ''}`);
  await ctx.close(); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
