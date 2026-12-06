/**
 * 出日课端到端（虚构委托）：纳采、安床、嫁娶分别选日 → 比较候选 → 定稿 → 带馆号打印（A4 PDF）；
 * 再走一份入宅日课。用法同 e2e/flow.cjs：node e2e/pro.cjs [base] [输出目录]
 */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const out = process.argv[3] || '.';
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };
const field = (page, label) => page.locator('.pro-form label', { hasText: label }).locator('input, select, textarea').first();

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/#/pro');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('text=新建婚嫁日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('甲先生、乙女士（虚构）');
  await page.check('label:has-text("打印客户称呼") input');
  await field(page, '女方生肖').selectOption('子');
  await field(page, '男方生肖').selectOption('寅');
  await field(page, '从哪个月起').fill('2027-03');
  await field(page, '看几个月').selectOption('1');
  // 纳采：待考证，师傅自定
  const nacai = page.locator('.pro-card', { hasText: '纳采（过大礼）' }).filter({ hasText: '师傅自定日期' });
  await nacai.locator('input[type=date]').fill('2027-02-20');
  await nacai.locator('textarea').fill('师傅据家传通书自定（示例）');
  // 安床：等候选
  const anchuang = page.locator('.pro-card', { has: page.locator('h3', { hasText: '安床' }) });
  await anchuang.locator('.pro-cands li').first().waitFor();
  const aCount = await anchuang.locator('.pro-cands li').count();
  assert(aCount > 0, `安床 2027-03 候选 ${aCount} 天`);
  // 比较 3 月 2 日与 3 月 20 日，并看同日对嫁娶的结论
  await anchuang.locator('.pro-cands li', { hasText: '2027年3月2日' }).getByRole('button', { name: '比较' }).click();
  await anchuang.locator('.pro-cands li', { hasText: '2027年3月20日' }).getByRole('button', { name: '比较' }).click();
  const cmp = await anchuang.locator('.pro-cmp').textContent();
  assert(cmp.includes('同日对「嫁娶（迎亲）」：不宜') && cmp.includes('同日对「嫁娶（迎亲）」：吉'), '比较表显示：同一天对安床与嫁娶结论不同（3/20 安床上吉、嫁娶不宜）');
  await anchuang.locator('.pro-cands li', { hasText: '2027年3月20日' }).getByRole('button', { name: '定为此日' }).click();
  const jiaqu = page.locator('.pro-card', { has: page.locator('h3', { hasText: '嫁娶' }) });
  await jiaqu.locator('.pro-cands li').first().waitFor();
  const jDays = await jiaqu.locator('.pro-d b').allTextContents();
  assert(jDays.length > 0 && !jDays.some((d) => d.includes('3月20日')), `嫁娶 2027-03 候选：${jDays.join('、')}（不含 3 月 20 日）`);
  await jiaqu.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await jiaqu.locator('label:has-text("时辰") input').fill('巳时（9–11 点）');
  await page.screenshot({ path: `${out}/pro-mobile.png`, fullPage: false });
  await page.click('.pro-final');
  await page.waitForSelector('.pro-versions li');
  assert((await page.textContent('.pro-versions')).includes('yuxiaji-compat@1.0.0'), '定稿第 1 版，记下规则集版本');
  await page.click('text=客户日课表');
  await page.waitForSelector('.print-sheet');
  const sheet = await page.textContent('.print-sheet');
  for (const s of ['某某堂', '某师傅', '甲先生、乙女士（虚构）', '纳采', '安床', '嫁娶', '2027年3月20日', '巳时（9–11 点）（师傅自填）', '师傅自定', 'yuxiaji-compat@1.0.0']) assert(sheet.includes(s), `日课表含「${s}」`);
  assert(!sheet.includes('属鼠'), '未勾选打印生肖时，日课表不印生肖');
  await page.screenshot({ path: `${out}/pro-print-preview.png`, fullPage: true });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-client.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.click('text=师傅核对单');
  await page.waitForSelector('.print-sheet');
  const master = await page.textContent('.print-sheet');
  assert(master.includes('✓') && master.includes('核对单'), '师傅核对单列出逐条依据');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  // 换页检查：把纳采意见写长，逼出第二页，再看每页是否都有馆号与署名。
  await nacai.locator('textarea').fill('师傅据家传通书自定（示例）。' + '此处为测试换页用的长段说明文字，'.repeat(160));
  await page.click('.pro-final');
  await page.locator('.pro-versions li').first().getByRole('button', { name: '师傅核对单' }).click();
  await page.waitForSelector('.print-sheet');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master-long.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.click('text=‹ 全部委托');
  // 入宅日课
  await page.click('text=新建入宅日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '从哪个月起').fill('2026-12');
  await field(page, '看几个月').selectOption('1');
  assert((await page.locator('label:has-text("女方生肖")').count()) === 0, '入宅日课不问生肖');
  await page.uncheck('.pro-items label:has-text("安床") input');
  const rz = page.locator('.pro-card', { has: page.locator('h3', { hasText: '入宅' }) });
  await rz.locator('.pro-cands li').first().waitFor();
  const rzDays = await rz.locator('.pro-d b').allTextContents();
  assert(rzDays.join('|') === ['2026年12月5日（周六）', '2026年12月8日（周二）', '2026年12月18日（周五）'].join('|'), `入宅 2026-12 候选：${rzDays.join('、')}`);
  await rz.locator('.pro-cands li').nth(2).getByRole('button', { name: '定为此日' }).click();
  await page.click('.pro-final');
  await page.click('text=客户日课表');
  const rzSheet = await page.textContent('.print-sheet');
  assert(rzSheet.includes('入宅日课') && rzSheet.includes('2026年12月18日') && !rzSheet.includes('安床') && !rzSheet.includes('生肖'), '入宅日课表只含入宅一项，无生肖栏');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-ruzhai.pdf`, format: 'A4', printBackground: true });
  assert(errors.length === 0, '页面无脚本错误 ' + errors.join(' | '));
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
