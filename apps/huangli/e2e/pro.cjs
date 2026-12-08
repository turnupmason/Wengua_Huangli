/**
 * 出日课端到端（虚构委托）：婚嫁（纳采、安床、嫁娶）分别选日 → 比较候选 → 定稿 → 带馆号打印（A4 PDF）；
 * 再走一份入宅日课、一份开业日课；检查浏览器「返回」逐层回到委托页、委托列表，手机上打印预览按屏宽缩放不横向滚动。
 * 第二轮试用（2026-12-07）：打印单不印内部话与「师傅自填」，客户单按日期排，推荐时辰带入印「推荐」，先后次序提醒，2099-12 越界。
 * 用法同 e2e/flow.cjs：node e2e/pro.cjs [base] [输出目录]
 */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const out = process.argv[3] || '.';
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };
const field = (page, label) => page.locator('.pro-form label', { hasText: label }).locator('input, select, textarea').first();
const card = (page, title) => page.locator('.pro-card', { has: page.locator('h3', { hasText: title }) });
const hash = (page) => page.evaluate(() => location.hash);
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
// App 页面、打印里不出内部用语（规则集名与版本、审定、底本待核、文件路径）。
const INTERNAL = /yuxiaji|规则集|审定|底本待核|docs\/|问卦•黄历 出具|师傅自填|日期来源|原名：|未计入|手机或电脑/;
const dates = (t) => [...t.matchAll(/(\d{4})年(\d{1,2})月(\d{1,2})日/g)].map((m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/#/today');
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + '/#/pro');
  await page.click('text=新建婚嫁日课');
  assert(/^#\/pro\?c=K\d{8}-\w{4}$/.test(await hash(page)), `进入委托，地址带委托号：${await hash(page)}`);
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('甲先生、乙女士（虚构）');
  await page.check('label:has-text("打印客户称呼") input');
  await field(page, '女方生肖').selectOption('丑');
  await field(page, '男方生肖').selectOption('巳');
  await field(page, '从哪个月起').fill('2027-03');
  await field(page, '看几个月').selectOption('3'); // 女属牛、男属蛇：1.20.0 下 3–5 月嫁娶有 5 月 24 日上吉等
  // 纳采：接「订婚定亲」，有规则候选
  const nacai = card(page, '纳采');
  await nacai.locator('.pro-cands li').first().waitFor();
  await nacai.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await nacai.locator('textarea').fill('师傅补充：女方家另择吉时（示例）');
  // 安床：比较头两个候选，看同日对嫁娶的结论
  const anchuang = card(page, '安床');
  await anchuang.locator('.pro-cands li').first().waitFor();
  const aCount = await anchuang.locator('.pro-cands li').count();
  assert(aCount > 1, `安床 2027-03 候选 ${aCount} 天`);
  await anchuang.locator('.pro-cands li').nth(0).getByRole('button', { name: '比较' }).click();
  await anchuang.locator('.pro-cands li').nth(1).getByRole('button', { name: '比较' }).click();
  const cmp = await anchuang.locator('.pro-cmp').textContent();
  assert(cmp.includes('同日对「嫁娶（迎亲）」'), '比较表列出同日对嫁娶的结论');
  await anchuang.locator('.pro-cands li').nth(1).getByRole('button', { name: '定为此日' }).click();
  const aDay = (await anchuang.locator('.pro-cands li').nth(1).locator('.pro-d b').textContent()).replace(/（.*$/, '');
  const jiaqu = card(page, '嫁娶');
  await jiaqu.locator('.pro-cands li').first().waitFor();
  await jiaqu.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await jiaqu.locator('label:has-text("时辰") input').fill('巳时（9–11 点）');
  await page.screenshot({ path: `${out}/pro-mobile.png`, fullPage: false });
  await page.click('.pro-final');
  await page.waitForSelector('.pro-versions li');
  assert(!INTERNAL.test(await page.textContent('.pro-page')), '委托页不出内部用语');
  await page.click('text=客户日课表');
  await page.waitForSelector('.print-sheet');
  assert(/&print=client&v=1$/.test(await hash(page)), `打印预览地址：${await hash(page)}`);
  const sheet = await page.textContent('.print-sheet');
  for (const s of ['某某堂', '某师傅', '甲先生、乙女士（虚构）', '纳采', '安床', '嫁娶', aDay, '巳时（9–11 点）']) assert(sheet.includes(s), `日课表含「${s}」`);
  assert(!sheet.includes('属牛'), '未勾选打印生肖时，日课表不印生肖');
  assert(!INTERNAL.test(sheet), '日课表不出内部用语');
  const rowDates = dates(await page.locator('.ps-table tbody').textContent());
  assert(rowDates.join() === [...rowDates].sort().join(), `客户日课表按日期先后排：${rowDates.join(' ')}`);
  assert(/属.者回避/.test(sheet) && !sheet.includes('先后次序'), '客户日课表印冲煞回避，不印先后次序提醒');
  assert((await page.locator('.print-sheet').getByText('某师傅').count()) === 1, '署名只印一次');
  // 手机上整张 A4 按屏宽缩小：不横向滚动，纸宽不超过屏宽
  const box = await page.locator('.print-sheet').boundingBox();
  assert((await noHScroll(page)) && box.width <= 390, `手机打印预览不横向滚动（纸宽 ${Math.round(box.width)}px）`);
  await page.screenshot({ path: `${out}/pro-print-preview.png`, fullPage: true });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-client.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  // 浏览器返回：回到委托页（不是今日）
  await page.goBack();
  await page.waitForSelector('.pro-versions li');
  assert(/^#\/pro\?c=K[\w-]+$/.test(await hash(page)), `浏览器返回回到委托页：${await hash(page)}`);
  await page.click('text=师傅核对单');
  await page.waitForSelector('.print-sheet');
  const master = await page.textContent('.print-sheet');
  assert(master.includes('✓') && master.includes('核对单'), '师傅核对单列出逐条依据');
  assert(!INTERNAL.test(master) && master.includes('师傅另定'), '核对单不出内部话；空时辰印「师傅另定」');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.waitForSelector('.pro-versions li');
  // 换页检查：把纳采补充意见写长，逼出第二页，再看每页是否都有馆号与署名。
  await nacai.locator('textarea').fill('师傅补充：女方家另择吉时（示例）。' + '此处为测试换页用的长段说明文字，'.repeat(160));
  await page.click('.pro-final');
  await page.locator('.pro-versions li').first().getByRole('button', { name: '师傅核对单' }).click();
  await page.waitForSelector('.print-sheet');
  assert(/&print=master&v=2$/.test(await hash(page)), '第 2 版核对单地址带版次');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master-long.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.click('text=‹ 全部委托');
  await page.waitForSelector('.pro-start');
  assert((await hash(page)) === '#/pro', '页面上的返回逐层回到委托列表');
  // 入宅日课
  await page.click('text=新建入宅日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '从哪个月起').fill('2026-12');
  await field(page, '看几个月').selectOption('1');
  assert((await page.locator('label:has-text("女方生肖")').count()) === 0, '入宅日课不问生肖');
  await page.uncheck('.pro-items label:has-text("安床") input');
  const rz = card(page, '入宅');
  await rz.locator('.pro-cands li').first().waitFor();
  const rzDay = (await rz.locator('.pro-d b').first().textContent()).replace(/（.*$/, '');
  await rz.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await page.click('.pro-final');
  await page.click('text=客户日课表');
  const rzSheet = await page.textContent('.print-sheet');
  assert(rzSheet.includes('入宅日课') && rzSheet.includes(rzDay) && !rzSheet.includes('安床') && !rzSheet.includes('生肖'), '入宅日课表只含入宅一项，无生肖栏');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-ruzhai.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.goBack();
  await page.goBack();
  await page.waitForSelector('.pro-start');
  assert((await hash(page)) === '#/pro', '浏览器返回两次：打印预览 → 委托页 → 委托列表');
  // 开业日课：开业、签约、安门各取第一个候选
  await page.click('text=新建开业日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('某某商行（虚构）');
  await page.check('label:has-text("打印客户称呼") input');
  await field(page, '从哪个月起').fill('2027-03');
  await field(page, '看几个月').selectOption('1');
  // 开业取日期最早的候选、安门取最晚的，尽量逼出「安门应早于开业」的提醒
  for (const t of ['开业开张', '签约交易', '安门']) {
    const k = card(page, t);
    await k.locator('.pro-cands li').first().waitFor();
    const ds = (await k.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
    const want = t === '安门' ? [...ds].sort().pop() : t === '开业开张' ? [...ds].sort()[0] : ds[0];
    await k.locator('.pro-cands li').nth(ds.indexOf(want)).getByRole('button', { name: '定为此日' }).click();
  }
  const kyCard = card(page, '开业开张');
  const kyDay = dates(await kyCard.locator('.pro-cands li.on .pro-d b').textContent())[0];
  const amDay = dates(await card(page, '安门').locator('.pro-cands li.on .pro-d b').textContent())[0];
  const warnShown = (await card(page, '安门').locator('.pro-warn').count()) > 0;
  assert(warnShown === (amDay >= kyDay), `安门 ${amDay}、开业 ${kyDay}：先后次序提醒${warnShown ? '已显示' : '不需要'}`);
  const hourBtn = kyCard.locator('.pro-hours button').first();
  await hourBtn.waitFor();
  const hourTxt = await hourBtn.textContent();
  assert(!/^(子|丑|寅)时/.test(hourTxt) || !(await kyCard.locator('.pro-hours button', { hasText: /^(辰|巳|午|未|申|酉|戌)时/ }).count()), `开业推荐时辰白天在前（第一个：${hourTxt}）`);
  await hourBtn.click();
  const picked = await kyCard.locator('label:has-text("时辰") input').inputValue();
  await page.click('.pro-final');
  await page.click('text=客户日课表');
  const kySheet = await page.textContent('.print-sheet');
  for (const s of ['开业日课', '某某商行（虚构）', '开业开张', '签约交易', '安门（装店门）', picked]) assert(kySheet.includes(s), `开业日课表含「${s}」`);
  assert(!INTERNAL.test(kySheet), '开业日课表不出内部用语');
  await page.screenshot({ path: `${out}/pro-kaiye-print-mobile.png`, fullPage: true });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-kaiye.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  // 桌面宽度：预览为原尺寸 A4
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForFunction(() => document.querySelector('.print-sheet').getBoundingClientRect().width > 700, null, { timeout: 5000 }).catch(() => {});
  const wide = await page.locator('.print-sheet').boundingBox();
  assert(Math.abs(wide.width - 794) < 2 && (await noHScroll(page)), `桌面打印预览为原尺寸 A4（${Math.round(wide.width)}px）`);
  await page.screenshot({ path: `${out}/pro-kaiye-print-desktop.png`, fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('text=‹ 返回');
  await page.waitForSelector('.pro-versions li');
  await page.click('text=师傅核对单');
  const kyMaster = await page.textContent('.print-sheet');
  assert(kyMaster.includes(`${picked}（推荐）`), `核对单上点选的时辰注「推荐」：${picked}`);
  assert(!warnShown || kyMaster.includes('先后次序提醒'), '核对单印先后次序提醒');
  await page.click('text=‹ 返回');
  await page.click('text=‹ 全部委托');
  // 越界：起始月 2099-12 看 3 个月，只查 2099-12，不说「连不上」
  await page.click('text=新建入宅日课');
  await field(page, '从哪个月起').fill('2099-12');
  await field(page, '看几个月').selectOption('3');
  await card(page, '入宅').locator('.pro-count').waitFor();
  const edge = await page.textContent('.pro-page');
  assert(edge.includes('可查到 2099 年 12 月') && !edge.includes('连不上'), '2099-12 起看 3 个月：截到 2099-12，提示可查范围，不说连不上');
  assert(errors.length === 0, '页面无脚本错误 ' + errors.join(' | '));
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
