// 端到端：推算每一项（2026-12-15 新增工具后）在 390 宽各跑一遍：页顶有介绍卡；必填的下拉框选第一项、日期类留默认，点运行按钮，
// 结果区出文字、不露代码残留（$、undefined、NaN、null、[object、{}）、页面不横向溢出、无脚本错误。
// 用法：node e2e/tools-all.cjs http://127.0.0.1:5180 [只跑这几项,逗号分隔] [打印结果前 N 字]；有问题退出码 1。需要 Playwright。开发服务器用会员模式。
const { chromium } = require('playwright');
const [BASE = 'http://127.0.0.1:5180', ONLY = '', SHOW = '0'] = process.argv.slice(2);
const LEAK = /(?<!US)\$|undefined|NaN|\bnull\b|\[object|[{}]/;
(async () => {
  const bad = [];
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await ctx.addInitScript(() => localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })));
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(BASE.replace(/\/$/, '') + '/#/tuisuan');
  await page.locator('.dj-tools a').first().waitFor();
  const ids = (await page.$$eval('.dj-tools a', (as) => as.map((a) => a.getAttribute('href').replace('#/tuisuan/', '')))).filter((id) => !ONLY || ONLY.split(',').includes(id));
  for (const id of ids) {
    await page.goto(BASE.replace(/\/$/, '') + '/#/tuisuan/' + id);
    const run = page.locator('form.pro-form button[type=submit]').first();
    await page.locator('form.pro-form button[type=submit], .dj-face').first().waitFor({ timeout: 20000 }).catch(() => {});
    for (const side of await page.locator('.dj-face').getByRole('button', { name: '东', exact: true }).all()) await side.click(); // 大门、动工的那一方：点一下就算选了
    const direct = !(await run.count()) && await page.locator('.dj-result').first().waitFor({ timeout: 20000 }).then(() => true, () => false); // 九宫格：点了方位就出，没有运行按钮
    if (!direct) try { await run.waitFor({ timeout: 20000 }); } catch { bad.push(`${id}：没有运行按钮`); continue; }
    if (!(await page.locator('.dj-tintro').count())) bad.push(`${id}：页顶没有介绍卡`);
    for (const sel of await page.locator('form.pro-form select:visible:enabled').all()) {
      const v = await sel.inputValue();
      if (v === '') { const n = await sel.locator('option').count(); if (n > 1) await sel.selectOption({ index: 1 }); }
    }
    for (const inp of await page.locator('form.pro-form :is(input[type=text], input:not([type]), textarea):visible:not([inputmode=numeric]):not([inputmode=decimal])').all()) if (!(await inp.isDisabled()) && !(await inp.inputValue())) await inp.fill((await inp.evaluate((e) => e.tagName)) === 'TEXTAREA' ? '梦见下雨' : '张');
    for (const inp of await page.locator('form.pro-form input[type=date]:visible:enabled').all()) if (!(await inp.inputValue())) await inp.fill('2015-05-01');
    if (!direct) await run.click();
    // 首次加载字库、按月筛日可能超过 2.5 秒。等结果或明确的表单错误，避免把仍在计算当成空结果。
    try {
      await page.waitForFunction(() => {
        const text = document.querySelector('.dj-result')?.innerText.trim();
        return (text && !/^正在|^加载中/.test(text)) || !!document.querySelector('.dj-field-err')?.innerText.trim();
      }, null, { timeout: 30000 });
    } catch { bad.push(`${id}：等待结果超时`); continue; }
    const t = (await page.locator('.dj-result').first().innerText().catch(() => '')).trim();
    const err = (await page.locator('.dj-field-err').allInnerTexts()).join(' ');
    if (!t) bad.push(`${id}：没有结果${err ? `（${err}）` : ''}`);
    if (LEAK.test(t)) bad.push(`${id}：露出「${t.match(LEAK)[0]}」：…${t.slice(Math.max(0, t.search(LEAK) - 30), t.search(LEAK) + 20)}…`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) bad.push(`${id}：390 宽横向溢出`);
    if (Number(SHOW)) console.log(`\n===== ${id}\n${t.slice(0, Number(SHOW))}`);
  }
  await browser.close();
  for (const e of errs) bad.push(`脚本错误：${e}`);
  for (const b of bad) console.log('✗', b);
  console.log(bad.length ? `共 ${bad.length} 处（${ids.length} 项）` : `ok（${ids.length} 项，0 处）`);
  process.exit(bad.length ? 1 : 0);
})();
