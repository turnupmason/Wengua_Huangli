/**
 * 出日课端到端（虚构委托）：婚嫁（纳采、安床、嫁娶）分别选日 → 比较候选 → 定稿 → 带馆号打印（A4 PDF）；
 * 再走一份入宅日课、一份开业日课；检查浏览器「返回」逐层回到委托页、委托列表，手机上打印预览按屏宽缩放不横向滚动。
 * 第二轮试用（2026-12-07）：打印单不印内部话与「师傅自填」，客户单按日期排，推荐时辰带入印「推荐」，先后次序提醒，2099-12 越界。
 * 用法同 e2e/flow.cjs：node e2e/pro.cjs [base] [输出目录] [会员地址]
 * 按服务器的会员状态（/api/entitlement）分两条路。免费版：能建委托、填资料、切家用版、导出，各项只见开通提示、没有候选与定日，
 * 定稿列出「还没有定日」；另给会员地址时，在会员端定稿一份入宅日课、把资料搬到免费端，已定稿的单子免费照常能打印。
 */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const out = process.argv[3] || '.';
const memberBase = process.argv[4] || '';
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };
// 第八轮 F26（D-0035 A）：首页先问「自己家用／替客户出单」；这里照原来的默认走专业版，要家用的进去再勾
const newKe = async (page, sel) => { await page.click(sel); const ask = page.getByRole('button', { name: '替客户出单' }); if (await ask.count()) await ask.first().click(); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); }; // 第十一轮 r30-5：选填的默认收起
// 宅主、女主人、店主、过世的人的生日是能切公历／农历的那一栏（.alm-jia-birth，没有 label 元素），公历时里面头一个框就是日期
const field = (page, label) => page.locator('.pro-form label, .pro-form .alm-jia-birth', { hasText: label }).locator('input:not([type=checkbox]), select, textarea').first(); // 「家用版」勾选框的说明里也有「馆号」
const card = (page, title) => page.locator('.pro-card', { has: page.locator('h3', { hasText: title }) });
// 第三十批：「今天」钉在这一天。原来跟着真日期走，各段写死的月份（2026-12、2027-03）一过期整段就走不下去。
const TODAY = '2026-12-24';
const hash = (page) => page.evaluate(() => location.hash);
// 有先后次序、冲新人主事人的提醒时，定稿前要先勾「已核对」（第四轮 G-13、G-08）
// 第六轮 G-74：「已核对」紧挨定稿键
// 资料没取完时没有「已核对」这一格、定稿键也灰着：等到其中一样出来
const final = async (page) => { const sure = page.locator('label.pro-sure input'); await page.waitForFunction(() => document.querySelector('label.pro-sure input') || document.querySelector('#pro-review .pro-final')?.disabled === false); if (await sure.count()) await sure.check(); await page.click('#pro-review .pro-final'); };
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
// 第七轮 R1（n3 x12 k19）：竖排单整张在屏内，最左一列与盖章框不被切（只看文档不横滚不够：原来容器自己溢出、左边被切）
const sheetFits = (page) => page.evaluate(() => [...document.querySelectorAll('.print-sheet, .print-sheet .ps-seal, .print-sheet footer')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; }));
// App 页面、打印里不出内部用语（规则集名与版本、审定、底本待核、文件路径、页码、复核记录）；简繁都查（第三轮 m2）。
const INTERNAL = /yuxiaji|规则集|規則集|审定|審定|底本待核|docs\/|问卦•黄历 出具|師傅自填|师傅自填|日期来源|日期來源|原名：|未计|未計|请师傅复核|請師傅複核|KX|PDF|复核|複核|存疑|手机或电脑|手機或電腦|全天按新月|你家：/;
const dates = (t) => [...t.matchAll(/(\d{4})年(\d{1,2})月(\d{1,2})日/g)].map((m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);

// 免费版：委托资料能填、能切家用版、能导出；各项只见开通提示，没有候选、比较、定日；已定稿的单子照常能打印（要会员地址才测）
async function freePro(page, ctx) {
  const month = TODAY.slice(0, 7);
  await page.goto(base + '/#/today');
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + '/#/pro');
  await newKe(page, 'text=新建：入宅日课');
  await page.locator('#pro-info').waitFor();
  assert(/^#\/pro\?c=\d{8}-\d{4}$/.test(await hash(page)), `免费：能建委托，地址带委托号：${await hash(page)}`);
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('甲先生、乙女士（虚构）');
  await field(page, /从哪个月起|婚期大概几月/).fill(month);
  await page.getByRole('group', { name: '大门朝哪边' }).getByRole('button', { name: '南', exact: true }).click();
  await field(page, '宅主生日').fill('1990-05-01');
  const lock = page.locator('.pro-page .alm-lock');
  assert((await lock.count()) === 1 && (await lock.getByRole('button', { name: '免费试 7 天，定稿打印' }).isVisible()) && (await lock.locator('.pro-sample').count()) === 1, '免费：定稿的地方是一张开通卡：样单小图、「免费试 7 天，定稿打印」');
  for (const t of ['入宅', '安床']) {
    const c = card(page, t);
    await c.waitFor();
    assert((t === '安床' || /其余候选、定日子、打印要会员，在这页最下面/ /* D-0038：免费先给一天，其余要会员；这句只在头一张卡说 */.test(await c.textContent())) && (await c.locator('.pro-cands li, .pro-cmp').count()) === 0 && (await c.getByRole('button', { name: '定为此日' }).count()) === 0, `免费：「${t}」只见开通提示，没有候选、比较、定日`);
    assert(((await c.textContent()).match(/上吉|次吉|大凶/g) ?? []).length <= 1, `免费：「${t}」最多给一天的等级，不出逐日等级`);
  }
  assert((await page.locator('.pro-versions li, .pro-final').count()) === 0 && !(await page.textContent('#pro-review')).includes('还没有定日'), '免费：没有按不动的定稿键，也不催「还没有定日」');
  assert(!INTERNAL.test(await page.textContent('.pro-page')), '免费：委托页不出内部用语');
  assert((await page.getByRole('button', { name: /导出这一份/ }).count()) === 1, '免费：能导出这一份');
  await page.click('text=改成自己家用');
  await page.waitForFunction(() => !document.querySelector('#pro-office')?.required);
  assert(true, '免费：能切成家用版（馆号不再必填）');
  if (!memberBase) { console.log('note - 没给会员地址，跳过「已定稿的单子免费照常能打印」'); return; }
  // 会员端定稿一份入宅日课，把本机资料搬到免费端（同一台设备会员到期的情形）
  const m = await ctx.newPage();
  await m.goto(memberBase + '/#/today');
  await m.evaluate(() => localStorage.clear());
  await m.goto(memberBase + '/#/pro');
  await newKe(m, 'text=新建：入宅日课');
  await field(m, '馆号').fill('某某堂');
  await field(m, '师傅署名').fill('某师傅');
  await field(m, /从哪个月起|婚期大概几月/).fill(month);
  await field(m, '看几个月').selectOption('2');
  await m.uncheck('.pro-items label:has-text("安床") input');
  const rz = card(m, '入宅');
  await rz.locator('.pro-cands li').first().waitFor();
  const rzDay = (await rz.locator('.pro-d b').first().textContent()).replace(/（.*$/, '');
  await rz.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await final(m);
  await m.waitForSelector('.pro-versions li');
  const c = /c=([\w-]+)/.exec(await hash(m))[1];
  const ls = await m.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  await m.close();
  await page.evaluate((x) => { localStorage.clear(); for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v); }, ls);
  await page.goto(base + `/#/pro?c=${c}`);
  await page.reload();
  await page.waitForSelector('.pro-versions li');
  assert((await page.locator('#pro-open').count()) === 1, '免费：会员时定稿的委托，页首能打开单子');
  await page.click('text=客户日课表');
  await page.waitForSelector('.print-sheet');
  const sheet = await page.textContent('.print-sheet');
  assert(sheet.includes('入宅日课') && sheet.includes(rzDay) && sheet.includes('某某堂') && !INTERNAL.test(sheet), `免费：已定稿的单子照常能打印客户日课表（${rzDay}）`);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-free-ruzhai.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
}

(async () => {
  const mode = await fetch(base + '/api/entitlement').then((r) => r.json()).then((j) => j.status).catch(() => 'member');
  console.log(`# 服务器会员状态：${mode}`);
  const browser = await chromium.launch();
  // 第六轮 O-06：等级按设备时区判时段里能用的时辰，固定东八区，结果不随跑测试的机器所在地变
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Shanghai' });
  await ctx.clock.install({ time: new Date(`${TODAY}T10:05:00+08:00`) }); // 「今天」钉住（同 e2e/screens.cjs），钟照常走
  const page = await ctx.newPage();
  // 两下至少隔 0.4 秒：同一处 0.35 秒内的第二下 App 不算（ui/Feel.tsx 防手快连点），真人也点不了这么快
  for (const proto of [Object.getPrototypeOf(page.locator('main')), Object.getPrototypeOf(page)]) { const click = proto.click; proto.click = async function (...a) { await page.waitForTimeout(400); return click.apply(this, a); }; }
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (mode === 'free') {
    await freePro(page, ctx);
    assert(errors.length === 0, '页面无脚本错误 ' + errors.join(' | '));
    await browser.close();
    return;
  }
  await page.goto(base + '/#/today');
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + '/#/pro');
  await newKe(page, 'text=新建：婚嫁日课');
  await page.locator('#pro-info').waitFor();
  assert(/^#\/pro\?c=\d{8}-\d{4}$/.test(await hash(page)), `进入委托，地址带委托号：${await hash(page)}`);
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('甲先生、乙女士（虚构）');
  assert(await page.isChecked('label:has-text("打印客户称呼") input'), '新委托默认打印客户称呼（第三轮 u1、u3）');
  await field(page, '新娘（女方）生肖').selectOption('丑');
  assert((await page.getByLabel(/^(新娘（女方）|女方)生年/).first().locator('option').nth(1).textContent()).match(/\d{4} \S\S$/), '生年下拉带公历年份');
  await page.uncheck('label:has-text("打印双方生肖") input');
  await field(page, '新郎（男方）生肖').selectOption('巳');
  await field(page, /从哪个月起|婚期大概几月/).fill('2028-03'); // 1.34.0（D-0031）：2027-03 起三个月嫁娶已没有能用的日子
  assert((await field(page, '看几个月').locator('option').count()) === 6, '看几个月最多 6 个月（第五轮裁决 37，G-53）');
  await field(page, '看几个月').selectOption('3'); // 女属牛、男属蛇：2028 年 3–5 月嫁娶有 5 月 6 日、18 日
  // 纳采：接「订婚定亲」，有规则候选
  const nacai = card(page, '纳采');
  await nacai.locator('.pro-cands li').first().waitFor();
  await nacai.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await nacai.locator('textarea[id^="pro-note-"]').fill('师傅补充：女方家另择吉时（示例）');
  // 安床：比较头两个候选，看同日对嫁娶的结论
  const anchuang = card(page, '安床');
  await anchuang.locator('.pro-cands li').first().waitFor();
  const aCount = await anchuang.locator('.pro-cands li').count();
  assert(aCount > 1, `安床 2028-03 候选 ${aCount} 天`);
  await anchuang.locator('.pro-cands li').nth(0).getByRole('button', { name: '比较' }).click();
  await anchuang.locator('.pro-cands li').nth(1).getByRole('button', { name: /^和.+比/ }).click();
  const cmp = await anchuang.locator('.pro-cmp').textContent();
  assert(cmp.includes('同日对「嫁娶（迎亲）」'), '比较表列出同日对嫁娶的结论');
  const [c1, c2] = await anchuang.locator('.pro-cmp tr:not(.pro-cmp-top) td').evaluateAll((es) => es.slice(0, 2).map((e) => e.getBoundingClientRect().toJSON())); // 一次量完：展开后页面还在滚，分两次量不是同一刻
  assert(c2.y >= c1.y + c1.height && Math.abs(c2.x - c1.x) < 2 && (await noHScroll(page)), '390 宽：两日比较逐条上下排（日期、定这天两栏并排）');
  await page.screenshot({ path: `${out}/pro-compare-390.png`, fullPage: false });
  await anchuang.locator('.pro-cands li').nth(1).getByRole('button', { name: '定为此日' }).click();
  assert((await anchuang.locator('.pro-cands li').count()) === 1 && (await anchuang.getByRole('button', { name: '换一天' }).count()) === 1, '定了日子只留那一天，另有「换一天」');
  const aDay = (await anchuang.locator('.pro-cands li').first().locator('.pro-d b').textContent()).replace(/（.*$/, '');
  const jiaqu = card(page, '嫁娶');
  await jiaqu.locator('.pro-cands li').first().waitFor();
  assert(/周堂值[夫姑堂翁第灶妇厨]（[大小]月从[夫妇][顺逆]数）/.test(await jiaqu.locator('.pro-cands li').first().textContent()), '嫁娶候选卡列周堂（第五轮裁决 38，只作资料）');
  // 第五轮裁决 37（G-07）：嫁娶在安床之后，候选只列安床定的日子之后的
  const jqDates = (await jiaqu.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
  assert(jqDates.every((d) => d > dates(aDay)[0]), `嫁娶候选都在安床（${aDay}）之后：${jqDates.slice(0, 3).join(' ')}…`);
  await jiaqu.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await jiaqu.locator('textarea[aria-label="时辰（选填）"]').fill('巳时（9–11 点）');
  // G-09：客户单理由预填建议，师傅可改可删
  const why1 = jiaqu.locator('label:has-text("客户单理由 1") textarea');
  assert(!/煞|利月|九星/.test(await why1.inputValue()), `客户单理由建议不带煞、大利月、九星：${await why1.inputValue()}`);
  await why1.fill('双方家长都方便（示例）');
  await jiaqu.locator('label:has-text("客户单理由 2") textarea').fill('');
  await field(page, '馆址').fill('某某路某号（虚构）');
  await page.screenshot({ path: `${out}/pro-mobile.png`, fullPage: false });
  await final(page);
  await page.waitForSelector('.pro-versions li');
  assert(!INTERNAL.test(await page.textContent('.pro-page')), '委托页不出内部用语');
  await page.click('text=客户日课表');
  await page.waitForSelector('.print-sheet');
  assert(/&print=client&v=1$/.test(await hash(page)), `打印预览地址：${await hash(page)}`);
  const sheet = await page.textContent('.print-sheet');
  for (const s of ['某某堂', '某师傅', '甲先生、乙女士（虚构）', '纳采', '安床', '嫁娶', aDay, '巳时（9–11 点，上午）']) assert(sheet.includes(s), `日课表含「${s}」`);
  assert(!sheet.includes('新娘属') && !sheet.includes('女方属'), '未勾选打印生肖时，日课表不印生肖');
  assert(/四柱：\S+年 \S+月 \S+日 \S+时/.test(sheet) && /干支：\S+年 \S+月 \S+日(?! \S+时)/.test(sheet), '日课表印四柱（定了时辰的到时；没定的叫「干支」，到日为止）');
  // 第五轮 G-69：「回避」改「当天宜谨慎」，与选日子、分享一致
  // 第八轮 K13-4、R12：和今日页同一套正冲名单（两个干支），九十岁以上不列
  assert(/冲\S（\S\S、\S\S正冲），煞[东南西北]，属\S [\d、]+ 岁者当天宜谨慎/.test(sheet), `日课表印冲某煞某方与岁数（G-06）：${(sheet.match(/冲\S（[^\n]{0,40}/) || [''])[0]}`);
  const whyCells = await page.locator('.ps-table td[data-k="简要理由"]').allTextContents();
  assert(whyCells.every((t) => !/^(上吉|次吉|平|凶|大凶)/.test(t) && !/煞|利月|九星/.test(t)), `客户单不印等级、不印带煞的理由（G-09）：${whyCells.join(' | ')}`);
  assert(sheet.includes('双方家长都方便（示例）') && sheet.includes('馆址：某某路某号（虚构）') && (await page.locator('.print-sheet [aria-label="盖章处"]').count()) === 1, '客户单印师傅改过的理由、馆址与盖章处（G-09、G-32）');
  assert(sheet.includes('时辰另定') && !sheet.includes('师傅另定'), '客户单空时辰印「时辰另定」');
  // 手机上每一用事排成小卡，栏名写在格子上方，不再一字一行（第三轮 n5）
  const cell = await page.locator('.ps-table tbody td[data-k="农历"]').first().boundingBox();
  assert(cell.width > 120, `手机打印预览按卡片排，农历格宽 ${Math.round(cell.width)}px`);
  assert(!INTERNAL.test(sheet), '日课表不出内部用语');
  const rowDates = dates((await page.locator('.ps-table tbody tr:not(.ps-end)').allTextContents()).join(' ')); // 第三十批 7-8：落款成了表格最后一行（tr.ps-end），不算进各件事的日期
  assert(rowDates.join() === [...rowDates].sort().join(), `客户日课表按日期先后排：${rowDates.join(' ')}`);
  assert(/属\S [\d、]+ 岁者当天宜谨慎/.test(sheet) && !sheet.includes('先后次序'), '客户日课表印冲煞（宜谨慎），不印先后次序提醒');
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
  assert(/^#\/pro\?c=[\w-]+$/.test(await hash(page)), `浏览器返回回到委托页：${await hash(page)}`);
  await page.click('text=师傅核对单');
  await page.waitForSelector('.print-sheet');
  const master = await page.textContent('.print-sheet');
  assert(master.includes('✓') && master.includes('核对单'), '师傅核对单列出逐条依据');
  assert(/周堂值\S（/.test(master), '核对单印嫁娶周堂');
  assert(!INTERNAL.test(master) && master.includes('时辰另定'), '核对单不出内部话；空时辰印「时辰另定」');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.waitForSelector('.pro-versions li');
  // 换页检查：把纳采补充意见写长，逼出第二页，再看每页是否都有馆号与署名。
  await nacai.getByRole('button', { name: '改一下' }).click(); // 定过稿的各项收成一行
  await nacai.locator('textarea[id^="pro-note-"]').fill('师傅补充：女方家另择吉时（示例）。' + '此处为测试换页用的长段说明文字，'.repeat(160));
  await final(page);
  await page.locator('.pro-versions li').first().getByRole('button', { name: '师傅核对单' }).click();
  await page.waitForSelector('.print-sheet');
  assert(/&print=master&v=2$/.test(await hash(page)), '第 2 版核对单地址带版次');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-master-long.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  await page.waitForSelector('.pro-start');
  assert((await hash(page)) === '#/pro', '页面上的返回逐层回到委托列表');
  // 入宅日课
  await newKe(page, 'text=新建：入宅日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03'); // 第三十批：原来写 2026-12，坐子山那个月只有 12月24日一天能办，太险
  await field(page, '看几个月').selectOption('1');
  assert((await page.locator('label:has-text("女方）生肖")').count()) === 0, '入宅日课不问生肖');
  await page.uncheck('.pro-items label:has-text("安床") input');
  await page.getByRole('group', { name: '大门朝哪边' }).getByRole('button', { name: '南', exact: true }).click();
  await field(page, '宅主生日').fill('1990-05-01');
  await field(page, '女主人生日').fill('1992-08-08');
  const rz = card(page, '入宅');
  await rz.locator('.pro-cands li').first().waitFor();
  const rzDay = (await rz.locator('.pro-d b').first().textContent()).replace(/（.*$/, '');
  await rz.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await final(page);
  await page.click('text=客户日课表');
  const rzSheet = await page.textContent('.print-sheet');
  assert(rzSheet.includes('入宅日课') && rzSheet.includes(rzDay) && !rzSheet.includes('安床') && !/新[郎娘]属/.test(rzSheet) /* 第三十批：理由里会有「和宅主（属马）的生肖六合」，要查的是没有新人生肖那一栏 */, '入宅日课表只含入宅一项，无生肖栏');
  assert(rzSheet.includes('大门朝南（坐子山）') && rzSheet.includes('宅主庚午年生') && rzSheet.includes('女主人壬申年生'), '入宅日课表印朝向、宅主与女主人生年（快照里存了）');
  // 第八轮 F28（D-0035 C）：分金在资料区选填，没填不印空栏
  assert(!rzSheet.includes('分金：'), '没填分金的单子不印空的分金栏（F28）');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: `${out}/rike-ruzhai.pdf`, format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.goBack();
  await page.goBack();
  await page.waitForSelector('.pro-start');
  assert((await hash(page)) === '#/pro', '浏览器返回两次：打印预览 → 委托页 → 委托列表');
  // 开业开店日课（D-0023 第 20 点，原开业日课）：进去勾开业、签约、安门；签约、安门、开业依次取最早的候选
  await newKe(page, 'text=新建：开业开店日课');
  assert((await page.locator('.pro-items .pro-why').textContent()).includes('也可以自己勾几件'), '开业开店日课新建先请勾要择的事');
  for (const t of ['签约交易', '安门', '开业开张']) await page.check(`.pro-items label:has-text("${t}") input`);
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '客户称呼').fill('某某商行（虚构）');
  await page.check('label:has-text("打印客户称呼") input');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('1');
  // 第六轮根因：后一件从前一件之后最近的好日子排起，第一张就是最近的
  let kyPrev = '';
  for (const t of ['签约交易', '安门', '开业开张']) {
    const k = card(page, t);
    await k.locator('.pro-cands li').first().waitFor();
    const ds = (await k.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
    assert(ds.every((d) => d >= kyPrev), `「${t}」候选都不早于前一件（${kyPrev || '无'}）`);
    // 签约取最早的（没有前一件，候选按好坏排）；安门、开业取第一张（前一件之后最近的）
    const want = t === '签约交易' ? [...ds].sort()[0] : ds[0];
    if (t === '开业开张') assert(!/办「开业开张」「/.test(await k.locator('.alm-rank').innerText()), '开业开张最吉卡句子不缺字');
    await k.locator('.pro-cands li').nth(ds.indexOf(want)).getByRole('button', { name: '定为此日' }).click();
    kyPrev = want;
  }
  const kyCard = card(page, '开业开张');
  // 第六轮回归新发现 5：最吉卡读得通（「…办「开业开张」的一天：排在「安门（装店门）」…之后、最近的好日子」）
  const kyDay = dates(await kyCard.locator('.pro-cands li.on .pro-d b').textContent())[0];
  // 补做2（J11）：开店三项起，已定的一项收成「已定 · 改一下」，先展开安门再看
  for (const t of ['安门', '开业开张']) { const open = card(page, t).getByRole('button', { name: '改一下' }); if (await open.count()) await open.click(); }
  const amDay = dates(await card(page, '安门').locator('.pro-cands li.on .pro-d b').textContent())[0];
  const warnShown = (await card(page, '安门').locator('.pro-warn').count()) > 0;
  assert(warnShown === (amDay >= kyDay), `安门 ${amDay}、开业 ${kyDay}：先后次序提醒${warnShown ? '已显示' : '不需要'}`);
  const hourBtn = kyCard.locator('.pro-hours button').first();
  await hourBtn.waitFor();
  const hourTxt = await hourBtn.textContent();
  assert(!/^(子|丑|寅)时/.test(hourTxt) || !(await kyCard.locator('.pro-hours button', { hasText: /^(辰|巳|午|未|申|酉|戌)时/ }).count()), `开业推荐时辰白天在前（第一个：${hourTxt}）`);
  // 安门：夜间不论等级都排在最后，每个时辰带一句理由，不说「你家」
  await card(page, '安门').locator('.pro-hours li').first().waitFor();
  const amHours = await card(page, '安门').locator('.pro-hours li').allTextContents();
  const firstNight = amHours.findIndex((t) => /^(子|丑|寅)时/.test(t));
  assert(amHours.length > 0 && (firstNight < 0 || amHours.slice(firstNight).every((t) => /^(子|丑|寅)时/.test(t))), `安门推荐时辰夜间都在最后：${amHours.map((t) => t.slice(0, 2)).join(' ')}`);
  assert(amHours.every((t) => /。$/.test(t) && !t.includes('你家')), '每个推荐时辰带一句理由，不说「你家」');
  assert(!(await card(page, '安门').textContent()).includes('不宜造'), '没选店门朝向时，不提醒「某季不宜造某方门」');
  await hourBtn.click();
  const picked = await kyCard.locator('textarea[aria-label="时辰（选填）"]').inputValue();
  await final(page);
  await page.click('text=客户日课表');
  const kySheet = await page.textContent('.print-sheet');
  for (const s of ['开业开店日课', '某某商行（虚构）', '开业开张', '签约交易', '安门（装店门）', picked]) assert(kySheet.includes(s), `开业开店日课表含「${s}」`);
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
  const hourLines = await page.locator('.ps-table td[data-k="时辰"]').evaluateAll((els) => els.map((el) => el.textContent + ' ' + new Set([...el.querySelectorAll('.ps-nw')].map((x) => Math.round(x.getBoundingClientRect().top))).size));
  assert(hourLines.length > 0 && hourLines.every((x) => +x.split(' ').pop() <= 2), `A4 上时辰最多两行，不一字一行（${hourLines.join('；')}）`);
  await page.screenshot({ path: `${out}/pro-kaiye-print-desktop.png`, fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('text=‹ 返回');
  await page.waitForSelector('.pro-versions li');
  await page.click('text=师傅核对单');
  const kyMaster = await page.textContent('.print-sheet');
  assert(kyMaster.includes(`${picked}（推荐）`), `核对单上点选的时辰注「推荐」：${picked}`);
  assert(!warnShown || kyMaster.includes('先后次序（只提醒'), '核对单印先后次序提醒');
  assert(!INTERNAL.test(kyMaster) && !kyMaster.includes('不宜造'), '开业核对单不出内部话，不印用不上的门向提醒');
  await page.click('text=‹ 返回');
  await page.waitForSelector('.pro-versions li');
  // 内容没改：不再出新版
  assert(await page.locator('#pro-review .pro-final').isDisabled(), '刚定稿、内容没改时不能再定稿');
  // 删除：先确认，删后可撤回
  await page.click('text=删掉这份委托');
  assert((await page.locator('.pro-delask').textContent()).includes('已定稿的 1 版也会一起删掉'), '删除前确认，并说明已定稿的版本也会删');
  await page.getByRole('button', { name: '确定删掉' }).click();
  await page.waitForSelector('.pro-undo');
  await page.click('.pro-undo button');
  assert((await page.locator('.pro-list li', { hasText: '某某商行（虚构）' }).count()) === 1, '删除后可撤回');
  // G-32：导出成文件、清空本机后再导入（换机）
  const nList = await page.locator('.pro-list li').count();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=/^导出全部/')]);
  const file = `${out}/weituo-export.json`;
  await dl.saveAs(file);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.pro-io');
  assert((await page.locator('.pro-list li').count()) === 0, '清空本机后没有委托');
  await page.locator('.pro-io input[type=file]').setInputFiles(file);
  await page.waitForSelector('.pro-import');
  assert((await page.locator('.pro-list li').count()) === 0 && (await page.locator('.pro-import li').count()) === nList, '导入前逐份预览，确认前不写入');
  await page.getByRole('button', { name: /确认导入/ }).click();
  await page.waitForSelector('.pro-list li');
  assert((await page.locator('.pro-list li').count()) === nList && (await page.textContent('.pro-io')).includes(`导入 ${nList} 份`), `导入后 ${nList} 份委托齐全`);
  await page.locator('.pro-io input[type=file]').setInputFiles(file);
  await page.waitForSelector('.pro-import');
  assert((await page.textContent('.pro-import')).includes('已经有了，不用再放') && !(await page.getByRole('button', { name: /确认导入/ }).count()), '重复文件无需覆盖');
  await page.locator('.pro-import').getByText('知道了').click();
  assert((await page.locator('.pro-list li').count()) === nList, '再导入一次：本机已有同号的不覆盖，不重复');
  // G-01：师傅自定候选以外的日子（所看月份以外也行）：照样看判语，须写意见，单子标「师傅自定」；G-32 竖排红单
  await newKe(page, 'text=新建：入宅日课');
  await field(page, '馆号').fill('某某堂');
  await field(page, '师傅署名').fill('某师傅');
  await field(page, '电话').fill('000-0000');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('1');
  await page.uncheck('.pro-items label:has-text("安床") input');
  const own = card(page, '入宅');
  await own.locator('.pro-count').waitFor();
  await own.locator('label:has-text("师傅自定日期") input').fill('2027-06-15');
  await own.locator('.pro-custom li').waitFor();
  const ownCard = await own.locator('.pro-custom li').textContent();
  assert(ownCard.includes('2027年6月15日') && ownCard.includes('师傅自定') && /上吉|次吉|平|凶/.test(ownCard), `自定日期（6 月，不在所看月份）照样显示判语：${ownCard.slice(0, 60)}…`);
  assert((await page.locator('.pro-problems').textContent()).includes('须写明意见'), '自定日期没写意见不能定稿');
  await own.locator('textarea[id^="pro-note-"]').fill('宅主另有安排，取此日（示例）');
  await final(page);
  await page.click('text=客户日课表');
  const ownSheet = await page.textContent('.print-sheet');
  assert(ownSheet.includes('2027年6月15日') && !ownSheet.includes('师傅自定') && ownSheet.includes('宅主另有安排') && ownSheet.includes('电话：000-0000'), '客户单印意见、电话；「师傅自定」只印在核对单（第四轮 G-06）');
  await page.check('label:has-text("竖排红单") input');
  await page.waitForSelector('.print-sheet.ps-red');
  // 第六轮 G-15：竖排里数字、短括号字间有不断行的连接符（U+2060），比对文字时去掉
  const redSheet = (await page.textContent('.print-sheet')).replace(/⁠/g, '');
  assert(redSheet.includes('二〇二七年六月十五日') && (await page.locator('.print-sheet [aria-label="盖章处"]').count()) === 1 && redSheet.includes('择日师：某师傅') && !INTERNAL.test(redSheet), '竖排红单：日期写汉字，有盖章处与署名，不出内部用语');
  assert(await page.locator('.ps-red-body').evaluate((el) => getComputedStyle(el).writingMode === 'vertical-rl'), '红单竖排');
  assert((await noHScroll(page)) && (await sheetFits(page)), '手机上竖排先给整张');
  await page.click('.print-sheet');
  assert((await noHScroll(page)) && !(await sheetFits(page)), '点一下放大看字，左右划的只是单子，页面不横滑');
  await page.click('.print-sheet');
  assert((await noHScroll(page)) && (await sheetFits(page)), '手机上红单不横向滚动，整张（含最左一列、盖章框）在屏内');
  // 第四轮 G-01：竖排内容整张在红纸里（不往外撑），标题在最右第一栏
  assert(await page.locator('.ps-red-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), '红单内容不溢出纸框');
  assert(await page.evaluate(() => { const s = document.querySelector('.print-sheet.ps-red').getBoundingClientRect(); const h = document.querySelector('.ps-red-body h1').getBoundingClientRect(); return h.right <= s.right + 1 && h.left >= s.left; }), '红单标题在纸内最右一栏');
  await page.screenshot({ path: `${out}/pro-red-mobile.png`, fullPage: true });
  await page.emulateMedia({ media: 'print' });
  const redPdf = await page.pdf({ path: `${out}/rike-red.pdf`, format: 'A4', printBackground: true, preferCSSPageSize: true });
  assert((redPdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1, '红单打印正好一页 A4');
  // 第五轮 G-21（k20）：勾「不印红底」，PDF 里不再铺红底色（#e23b33）
  const fills = (buf) => [...buf.toString('latin1').matchAll(/stream\r?\n/g)].map((m) => { try { return require('zlib').inflateSync(buf.subarray(m.index + m[0].length)).toString('latin1'); } catch { return ''; } }).join('');
  assert(fills(redPdf).includes('.8863 .2314 .2 rg'), '红单 PDF 铺红底');
  await page.emulateMedia({ media: 'screen' });
  await page.check('label:has-text("不印红底") input');
  // 先切回打印样式再出 PDF：Playwright 在 emulateMedia screen 之后出的 PDF 用的是屏幕样式（带顶栏底栏，3 页；第五轮 G-88 就是这样来的）
  await page.emulateMedia({ media: 'print' });
  const noBgPdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  await page.emulateMedia({ media: 'screen' });
  assert(!fills(noBgPdf).includes('.8863 .2314 .2 rg') && (noBgPdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1, '勾「不印红底」：PDF 不铺红底，仍是一页');
  await page.uncheck('label:has-text("不印红底") input');
  await page.click('text=‹ 返回');
  await page.click('text=师傅核对单');
  assert(!(await page.locator('.print-sheet.ps-red').count()) && (await page.textContent('.print-sheet')).includes('师傅自定'), '核对单仍是横排，标「师傅自定」');
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  // 建房安葬（原造葬，第五轮裁决 38 改名）：竖造、安葬分开填坐山；坐山资料不出页码与复核记录；起始 1901-01 时说「已经过去」
  assert(!(await page.textContent('.pro-start')).includes('造葬日课'), '委托列表不再叫「造葬日课」');
  await newKe(page, 'text=新建：建房安葬日课');
  assert(!(await page.isChecked('label:has-text("竖造") input')), '新建建房安葬日课不默认勾竖造（第四轮 G-32）');
  await page.check('label:has-text("竖造（起房）") input');
  await page.check('label.pro-check:has-text("安葬") input');
  await field(page, '房子坐山').selectOption('子');
  await field(page, '坟背靠的方向').selectOption('卯');
  await field(page, /从哪个月起|婚期大概几月/).fill('1901-01');
  await field(page, '看几个月').selectOption('1');
  await card(page, '竖造').locator('.pro-count').waitFor();
  assert((await card(page, '竖造').locator('.pro-count').textContent()).includes('都已经过去了'), '1901-01 起看：说日子已经过去，不说「诸书合看」');
  await page.locator('.pro-shanpanel').nth(1).waitFor(); // 两份坐山资料各自加载，等第二份到了再数
  assert((await page.locator('.pro-shanpanel').count()) === 2, '房子、坟两座山各一份坐山资料');
  assert(!INTERNAL.test(await page.textContent('.pro-page')), '建房安葬委托页（含坐山资料）不出内部用语');
  await page.click('button.pro-back');
  // 第五轮裁决 38（G-47）：建房安葬客户单也能出竖排；有安葬是白事，白底不用红
  await newKe(page, 'text=新建：建房安葬日课');
  await page.click('text=改成自己家用');
  await page.check('label.pro-check:has-text("安葬") input');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('2');
  const az = card(page, '安葬');
  await az.locator('.pro-count').waitFor();
  if (await az.locator('.pro-cands li').count()) await az.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  else await az.locator('label:has-text("自己定日期") input').fill('2027-03-20');
  await final(page);
  // 第六轮 G-01：家用版叫「日课单」「核对单」
  assert((await page.locator('.pro-versions button').allTextContents()).join() === '日课单,核对单', '家用版定稿后按钮叫「日课单」「核对单」');
  await page.click('.pro-versions button:has-text("日课单")');
  await page.check('label:has-text("竖排白底单") input');
  await page.waitForSelector('.print-sheet.ps-red.is-mourn');
  assert((await page.locator('.print-sheet').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(255, 255, 255)' && !(await page.locator('label:has-text("不印红底")').count()), '安葬的竖排单白底，没有「不印红底」（本来就不印红）');
  assert(!INTERNAL.test(await page.textContent('.print-sheet')) && (await noHScroll(page)) && (await sheetFits(page)), '白底竖排单不出内部用语，手机上不横向滚动、整张在屏内');
  await page.screenshot({ path: `${out}/pro-zang-white-mobile.png`, fullPage: true });
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  // 开业开店日课（家用版）：签约→装修开工→拜神入伙→开张，后一件只列前一件之后的日子（裁决 37，G-07）
  await newKe(page, 'text=新建：开业开店日课');
  await page.click('text=改成自己家用');
  for (const t of ['签约交易', '装修开工', '拜神入伙', '开业开张']) await page.check(`.pro-items label:has-text("${t}") input`);
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('2');
  let prev = '';
  for (const t of ['签约', '装修开工', '拜神入伙', '开张']) {
    const k = card(page, t);
    await k.locator('.pro-cands li').first().waitFor();
    const ds = (await k.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
    // 第六轮 G-34：拜神入伙、开张不和装修开工同一天；拜神入伙和开张可以同一天
    assert(ds.length > 0 && ds.every((d) => (t === '拜神入伙' ? d > prev : d >= prev)), `开店「${t}」候选 ${ds.length} 天，都不早于前一件（${prev || '无'}）`);
    const pick = ds[Math.min(2, ds.length - 1)];
    await k.locator('.pro-cands li').nth(ds.indexOf(pick)).getByRole('button', { name: '定为此日' }).click();
    prev = pick;
  }
  await final(page);
  await page.click('.pro-versions button:has-text("日课单")');
  const kdSheet = await page.textContent('.print-sheet');
  for (const s of ['开业开店日课', '签约', '装修开工', '拜神入伙', '开张']) assert(kdSheet.includes(s), `开业开店日课表含「${s}」`);
  // 第八轮 F13（D-0035 B）：家用版两种单子都不印等级（等级只在核对单）；原 D-0023 第 26 点「家用版印等级」作废
  assert(!/等级：/.test(kdSheet), '家用版日课单不印等级');
  assert(!INTERNAL.test(kdSheet) && !kdSheet.includes('择日师'), '开店日课（家用版）不出内部用语、不印择日师');
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  // 第五轮裁决 38（G-19）：宝宝日课（家用版）：满月酒、剃胎头从满月起，百日在满月之后；家用版自定日期不写备注也能定稿（裁决 37，G-39）
  await newKe(page, 'text=新建：宝宝日课');
  // 第七轮 x7、x9、x1：六种日课新建都不默认勾家用版（照首页「新建后勾『家用版』」点下去不会反而取消），这里照首页说的勾上
  assert((await page.locator('text=替客户出的单子').count()) === 1, '宝宝日课新建不默认家用版（与其余五种一致）');
  await page.click('text=改成自己家用');
  assert((await page.locator('text=自己家用的单子').count()) === 1, '宝宝日课改成家用版');
  // D-0023 第 15 点：没填生日先不列日子
  await page.locator('.pro-problems').getByText('请先填写宝宝生日').click();
  // 主线 27978240：触屏上日期框只翻过去、不聚焦（免得弹出选择轮盖住提示），所以查生日栏已滚进屏幕
  assert(await page.locator('#pro-baby').evaluate((el) => { const r = el.getBoundingClientRect(); return document.activeElement === el || (r.top >= 0 && r.bottom <= innerHeight); }), '未填生日仅提示一次，点击返回生日栏');
  assert((await card(page, '满月酒').locator('.pro-cands li').count()) === 0, '宝宝日课没填生日不列候选');
  await field(page, '宝宝生日').fill('2027-02-10'); // 虚构；满月 2027-03-11，百日 2027-05-20
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('2');
  const my = card(page, '满月酒');
  await my.locator('.pro-cands li').first().waitFor();
  const myDs = (await my.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
  assert(myDs.every((d) => d >= '2027-03-11' && d <= '2027-04-10'), `满月酒候选都在满月（3月11日）以后 30 天内：${myDs.slice(0, 3).join(' ')}…`);
  await my.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  const br = card(page, '百日');
  await br.locator('.pro-cands li').first().waitFor();
  assert((await br.textContent()).includes('从百日（5月20日）起排'), '百日从出生第 100 天那个月起看');
  const brDs = (await br.locator('.pro-cands li .pro-d b').allTextContents()).map((x) => dates(x)[0]);
  // 第六轮 G-11：百日从第 100 天起、最多 30 天
  assert(brDs.length > 0 && brDs.every((d) => d >= '2027-05-20' && d <= '2027-06-19'), `百日候选在第 100 天（5月20日）起 30 天内：${brDs.slice(0, 3).join(' ')}…`);
  await br.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  const tt = card(page, '剃胎头');
  await tt.locator('.pro-count').waitFor();
  await tt.locator('label:has-text("自己定日期") input').fill('2027-08-08');
  await tt.locator('.pro-custom li').waitFor();
  assert(!(await page.locator('.pro-problems').count()) || !(await page.textContent('.pro-problems')).includes('备注'), '家用版自定日期：备注选填，不拦定稿');
  await final(page);
  await page.click('.pro-versions button:has-text("日课单")');
  const bbSheet = await page.textContent('.print-sheet');
  for (const s of ['宝宝日课', '满月酒', '剃胎头', '百日', '宝宝丁未年生']) assert(bbSheet.includes(s), `宝宝日课表含「${s}」`);
  assert(!INTERNAL.test(bbSheet), '宝宝日课表不出内部用语');
  await page.screenshot({ path: `${out}/pro-baobao-print-mobile.png`, fullPage: true });
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  // 第六轮 G-08、M-10：两日比较开着时改前一项（定前项、自定前项日期），不白屏；比较的日子不在候选里了就收起
  await newKe(page, 'text=新建：婚嫁日课');
  await field(page, '新娘（女方）生肖').selectOption('卯');
  await field(page, '新郎（男方）生肖').selectOption('辰');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-03');
  await field(page, '看几个月').selectOption('6');
  const ac8 = card(page, '安床');
  await ac8.locator('.pro-cands li').nth(1).waitFor();
  await ac8.locator('.pro-cands li').nth(0).getByRole('button', { name: '比较' }).click();
  await ac8.locator('.pro-cands li').nth(1).getByRole('button', { name: /^和.+比/ }).click();
  await ac8.locator('.pro-cmp').waitFor();
  await ac8.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  await card(page, '纳采').locator('label:has-text("师傅自定日期") input').fill('2027-03-03');
  await page.waitForTimeout(2500);
  const jq8 = card(page, '嫁娶');
  if ((await jq8.locator('.pro-cands li').count()) > 1) {
    await jq8.locator('.pro-cands li').nth(0).getByRole('button', { name: '比较' }).click();
    await jq8.locator('.pro-cands li').nth(1).getByRole('button', { name: /^和.+比/ }).click();
    const chg = card(page, '纳采').getByRole('button', { name: '换一天', exact: true }); if (await chg.count()) await chg.click();
    await card(page, '纳采').locator('.pro-cands li').last().getByRole('button', { name: '定为此日' }).click().catch(() => {});
    await page.waitForTimeout(2500);
  }
  assert((await page.locator('body').innerText()).length > 500 && errors.length === 0, `比较开着时改前一项不白屏：${errors.join(' | ')}`);
  await page.click('button.pro-back');
  // 第六轮回归（rG 新发现 1、A-05、A-26、G-01、G-42）：入宅家用版、以女主人为主（男主人 1992 属猴、女主人 1994 属狗），入宅自定 1/23（丙申冲猴）、安床自定 1/9
  const LEAK = /\$|undefined|NaN|\[object|[{}]/;
  await newKe(page, 'text=新建：入宅日课');
  await page.click('text=改成自己家用');
  await page.getByRole('group', { name: '大门朝哪边' }).getByRole('button', { name: '南', exact: true }).click();
  await page.locator('.alm-jia-birth', { hasText: '宅主生日' }).locator('input[type=date]').first().fill('1992-05-01');
  await page.locator('.alm-jia-birth', { hasText: '女主人生日' }).locator('input[type=date]').first().fill('1994-05-01');
  await page.check('label.pro-check:has-text("以女主人为主") input');
  await field(page, /从哪个月起|婚期大概几月/).fill('2027-01');
  await field(page, '看几个月').selectOption('2');
  await card(page, '入宅').locator('.pro-count').waitFor();
  await card(page, '入宅').locator('label:has-text("定日期") input[type=date]').fill('2027-01-23');
  await card(page, '安床').locator('label:has-text("定日期") input[type=date]').fill('2027-01-09');
  await page.waitForTimeout(2500);
  const k21page = await page.locator('body').innerText();
  assert(!k21page.includes('由师傅定') && !LEAK.test(k21page), '家用版委托页不说「由师傅定」，不露代码残留（G-01）');
  await final(page);
  await page.click('.pro-versions button:has-text("核对单")');
  await page.waitForSelector('.print-sheet');
  const k21 = await page.textContent('.print-sheet');
  assert(!k21.includes('✕ 这天冲男主人') && !/男主人的生肖：没有冲/.test(k21.split('入宅（搬家入宅）')[1]?.split('安床')[0] ?? ''), '以女主人为主：核对单不给男主人打 ✕，也不再说他「没有冲」（rG 新发现 1、A-05、A-26）');
  assert(!k21.includes('由师傅定') && !LEAK.test(k21), '家用版核对单不说「由师傅定」、不露代码残留（G-01）');
  assert(!/只安床、不动工就不受影响（要装修/.test(k21), '核对单安床不带「要装修请另挑室内装修」（G-42；入宅一格照留）');
  await page.click('text=‹ 返回');
  await page.click('button.pro-back');
  // 越界：起始月 2099-12 看 3 个月，只查 2099-12，不说「连不上」
  await newKe(page, 'text=新建：入宅日课');
  await field(page, /从哪个月起|婚期大概几月/).fill('2099-12');
  await field(page, '看几个月').selectOption('3');
  await card(page, '入宅').locator('.pro-count').waitFor();
  const edge = await page.textContent('.pro-page');
  assert(edge.includes('可查到2099年12月') && !edge.includes('连不上'), '2099-12 起看 3 个月：截到 2099-12，提示可查范围，不说连不上');
  assert(errors.length === 0, '页面无脚本错误 ' + errors.join(' | '));
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
