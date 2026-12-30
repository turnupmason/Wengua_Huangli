/**
 * 端到端冒烟（Playwright，环境里预装；不在 package.json 依赖中）。先起开发服务器：
 *   HUANGLI_DEV_ENTITLEMENT=member HUANGLI_DEV_DELAY_MS=800 npx vite --host 127.0.0.1 --port 5180
 * 再跑：node e2e/flow.cjs [http://127.0.0.1:5180] [截图目录] [会员地址]
 * 走「独立启动 → 今日黄历 → 搬家入宅 → 本月候选 → 点候选看依据 → 跨月／跨年后选中日一致」，并截手机与桌面图。
 * 断言写死 2026-12（今日页）与 2027-12 搬家（1.34.0 起）的数据（候选按好坏排序）。改判定、升规则集后要按新数据更新这里。
 * 按服务器的会员状态（/api/entitlement）分两条路：免费版（HUANGLI_DEV_ENTITLEMENT=free）走今日、选日子预告与开通卡、按我家重算预告、
 * 点预告的日子看通用宜忌、复制文字、翻月、婚嫁选生肖，并断言看不到逐日等级、候选列表、依据原话与时辰；
 * 另给会员地址（第三个参数）时再测分享落地页：会员复制链接、免费打开。预告只答今天起的月份，免费这条路不固定时钟。
 */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const shots = process.argv[3] || '.';
const memberBase = process.argv[4] || '';
const assert = (c, m) => { if (!c) { throw new Error('FAIL: ' + m); } console.log('ok -', m); };

async function selectedState(page) {
  return page.evaluate(() => {
    const sel = document.querySelector('.alm-cell.is-sel');
    const on = document.querySelector('.alm-list button.on');
    const leafDay = document.querySelector('.alm-side .leaf-day')?.textContent;
    const top = document.querySelector('.alm-side .leaf-top span')?.textContent;
    return { cell: sel?.getAttribute('data-date') ?? null, // 格子已改用 aria-description 读日期（不再有 aria-label），按 data-date 认
      list: on?.querySelector('.d b')?.textContent ?? null, leafDay, top, hash: location.hash, verdict: document.querySelector('.alm-verdict-head')?.textContent ?? null, empty: !!document.querySelector('.alm-empty-detail') };
  });
}

const count = (page, sel) => page.locator(sel).count();
const ymdSh = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(t);
const nextMonth = (m) => { const [y, n] = m.split('-').map(Number); return n === 12 ? `${y + 1}-01` : `${y}-${String(n + 1).padStart(2, '0')}`; };
// 免费版看不到的：月历上的逐日等级印、候选列表与排名、详情结论卡、依据原话、选日子里的时辰
const MEMBER_ONLY = { 月历逐日等级: '.alm-cell .seal, .alm-cell .seal-x', 候选列表: '.alm-list li', 最吉卡: '.alm-rank', 详情结论: '.alm-verdict', 依据原话: '.alm-orig, .alm-quote, .alm-listquote, .alm-tierwhy', 时辰: '.alm-side .zl-hours' };
// 设计复审 cbffe03b 起：顶上预告免费说出的那一天，月历上也盖同一个章——这一格不算泄露
const teaserSeal = (page) => page.evaluate(() => {
  const said = [...document.querySelectorAll('.alm-teaser button')].flatMap((x) => [...`${x.textContent} ${x.getAttribute('aria-label') ?? ''}`.matchAll(/(\d+)月(\d+)日/g)]); // 第十一轮：结论卡点到名的几天（含「哪天也可以考虑」）都盖章
  return [...document.querySelectorAll('.alm-cell[data-date]')].filter((c) => { const [, m, dd] = c.dataset.date.split('-').map(Number); return c.querySelector('.seal') && said.some((d) => m === +d[1] && dd === +d[2]); }).length;
});
// D-0038 第 2 条：免费那一天「每部书怎么说」完整打开；别的日子照旧看不到
const freeBest = new Set(); // 免费送的那天（预告接口带 books 的一天）；落地页不列预告行，靠它认
const watchBest = (page) => page.on('response', async (r) => { if (/almanac\/teaser/.test(r.url())) { const j = await r.json().catch(() => null); if (j?.best?.books) freeBest.add(j.best.date); } });
const onTeaserDay = async (page) => freeBest.has(await page.evaluate(() => new URLSearchParams(location.hash.split('?')[1]).get('d'))) || page.evaluate(() => {
  const days = [...document.querySelectorAll('.alm-teaser :is(.alm-teaser-day, .pick-sum-row)')].map((x) => x.textContent.match(/(\d+)月(\d+)日/)).filter(Boolean);
  const on = document.querySelector('.alm-cell.on[data-date], .alm-cell[aria-pressed="true"][data-date], .alm-cell[aria-selected="true"][data-date]')?.dataset.date.split('-').map(Number);
  return !!on && days.some((d) => on[1] === +d[1] && on[2] === +d[2]);
});
async function noMemberOnly(page, tag) {
  const seen = [];
  const own = await onTeaserDay(page);
  for (const [k, sel] of Object.entries(MEMBER_ONLY)) { if (own && k === '依据原话') continue; const n = await count(page, sel) - (k === '月历逐日等级' ? await teaserSeal(page) : 0); if (n) seen.push(`${k} ${n}`); }
  assert(!seen.length, `${tag}：免费看不到逐日等级、候选、依据原话与时辰${seen.length ? `（看到了 ${seen.join('，')}）` : ''}`);
}
const teaserDone = (page) => page.waitForFunction(() => { const t = document.querySelector('.alm-teaser')?.textContent ?? ''; return t && !/正在查/.test(t); });

async function freeFlow(page, name) {
  const today = ymdSh(new Date());
  const month = today.slice(0, 7);
  await page.goto(base + `/#/pick?e=banjia&m=${month}`);
  await page.waitForSelector('.alm-teaser');
  await teaserDone(page);
  const teaser = await page.textContent('.alm-teaser');
  assert(/搬家|好日子/.test(teaser) && /好日子|可以考虑/.test(teaser), `${name}: 免费：本月搬家预告（${teaser.trim().slice(0, 50)}…）`);
  // 开通卡收在「会员多看什么」折叠里，点开才看到按钮
  await page.click('details:has(.alm-lock) > summary');
  const lock = page.locator('.alm-lock');
  assert((await lock.count()) === 1 && /每天为什么好/.test(await lock.textContent()) && (await lock.getByRole('button', { name: '免费试 7 天' }).isVisible()), `${name}: 免费：点开「会员可看」，开通卡写会员多看什么、有「免费试 7 天」按钮`);
  await page.waitForSelector('.alm-cell', { timeout: 15000 });
  // 第十轮复测 p02-N2：手机上本月过去的整周先收起，点「看 1–20日」展开
  const early = page.getByRole('button', { name: /^看 ?1–\d+日/ });
  if (await early.count()) await early.first().click();
  await page.waitForFunction(() => document.querySelectorAll('.alm-cell').length >= 28, null, { timeout: 15000 }).catch(() => {});
  assert((await count(page, '.alm-cell')) >= 28, `${name}: 免费：月历照常有`);
  await noMemberOnly(page, `${name}: 免费本月`);
  assert(/要会员/.test(await page.textContent('.alm-basis')), `${name}: 免费：「这一天的依据」写明要会员`);
  // 点预告里的日子：月历、详情、地址同步，只给这天的通用宜忌
  const dayBtn = page.locator('.alm-teaser :is(.alm-teaser-day, .pick-sum-row)', { hasText: /\d+月\d+日/ }).first();
  if (await dayBtn.count()) {
    const label = await dayBtn.textContent();
    const [, mo, d] = /(\d+)月(\d+)日/.exec(label); // 第一行可能是往后月份的
    await dayBtn.click();
    await page.waitForFunction((dd) => document.querySelector('.alm-side .leaf-day')?.textContent === dd, d);
    assert((await page.evaluate(() => location.hash)).includes(`-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`), `${name}: 免费：点预告里的 ${label.trim()}，详情与地址跟着到这天`);
    await noMemberOnly(page, `${name}: 免费点日子后`);
  } else console.log('note -', name, ': 本月预告没有点得到的日子（这个月余下没有能办的）');
  // 复制文字：免费也能把这天的通用宜忌发出去
  const copy = page.locator('.alm-share-card').getByRole('button', { name: '复制文字', exact: true }) /* 复审 g1-45：分享单独一张卡 */;
  await copy.click();
  await page.waitForFunction(() => window.__clip.some((t) => t.includes('这天通用的宜忌')));
  assert(true, `${name}: 免费：复制文字带这天通用的宜忌`);
  // 填「我家」保存：预告按你家重算
  await page.click('.alm-jia > summary');
  await page.fill('.alm-jia-body input[type=date]', '1985-06-12');
  await page.click('.alm-jia-eight >> text="西"');
  await page.click('.alm-jia-ok');
  await page.waitForFunction(() => /已按/.test(document.querySelector('.alm-teaser > small')?.textContent ?? ''));
  assert(true, `${name}: 免费：填了「我家」，预告写「已按……算」`);
  await noMemberOnly(page, `${name}: 免费按我家`);
  // 翻到下个月：预告跟着换月（点结论卡第一行可能已经到了后面的月份）
  const nm = nextMonth(/m=(\d{4}-\d\d)/.exec(await page.evaluate(() => location.hash))[1]);
  await page.click('button[aria-label="下个月"]');
  await page.waitForFunction((m) => location.hash.includes(`m=${m}`), nm);
  await page.waitForFunction((n) => (document.querySelector('.alm-teaser')?.textContent ?? '').includes(`${n}月`) && !/正在查/.test(document.querySelector('.alm-teaser').textContent), Number(nm.slice(5)));
  await page.waitForFunction(() => /[&]d=/.test(location.hash), null, { timeout: 5000 }).catch(() => {}); // 等选中的那天落定
  assert(true, `${name}: 免费：翻到 ${nm}，预告换成下个月`);
  await noMemberOnly(page, `${name}: 免费下个月`);
  if (name === 'mobile') await page.screenshot({ path: `${shots}/${name}-free-pick.png`, fullPage: true });
  // 婚嫁：选好双方生肖才出预告
  await page.goto(base + `/#/pick?e=jiaqu&m=${month}`);
  await page.waitForSelector('select[aria-label="新娘生肖"]');
  await page.selectOption('select[aria-label="新娘生肖"]', '子');
  await page.selectOption('select[aria-label="新郎生肖"]', '寅');
  await page.waitForFunction(() => /只按生肖粗看/.test(document.querySelector('.alm-page')?.textContent.replace(/\u200b/g, '') ?? ''));
  assert(true, `${name}: 免费：婚嫁选好双方生肖，预告按双方生肖算`);
  await noMemberOnly(page, `${name}: 免费婚嫁`);
  // 分享落地页：会员复制明天的出行链接，免费打开看分享人的结论，自己仍看不到逐日等级与依据
  if (!memberBase) { console.log('note -', name, ': 没给会员地址，跳过分享落地页'); return; }
  const tomorrow = ymdSh(new Date(Date.now() + 864e5));
  await page.goto(memberBase + `/#/pick?e=chuxing&m=${tomorrow.slice(0, 7)}&d=${tomorrow}`);
  await page.waitForSelector('.alm-verdict');
  await page.getByRole('button', { name: '复制链接', exact: true }).last().click();
  await page.waitForFunction(() => window.__clip.some((t) => /[#&?]s=/.test(t)));
  const link = await page.evaluate(() => window.__clip.filter((t) => /[#&?]s=/.test(t)).at(-1));
  await page.goto(link.replace(/^https?:\/\/[^/#]+/, base));
  await page.waitForSelector('.alm-snap :is(.seal, .alm-snap-say)'); // 明天出行正好是凶的不盖章，写「这天不算好」
  const snap = await page.textContent('.alm-snap');
  assert(/有人分享给你的日子/.test(snap) && /出行/.test(snap), `${name}: 免费打开分享链接：先看到分享的那天和结论`);
  assert((await count(page, '.alm-lock')) === 1, `${name}: 免费落地页仍有开通卡`);
  await noMemberOnly(page, `${name}: 免费落地页`);
  if (name === 'mobile') await page.screenshot({ path: `${shots}/${name}-free-landing.png` });
}

(async () => {
  const mode = await fetch(base + '/api/entitlement').then((r) => r.json()).then((j) => j.status).catch(() => 'member');
  console.log(`# 服务器会员状态：${mode}`);
  const browser = await chromium.launch();
  for (const [name, ctxOpts] of [['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['desktop', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }]]) {
    const ctx = await browser.newContext({ ...ctxOpts, timezoneId: 'Asia/Shanghai' }); // 第六轮 O-06：固定东八区，等级不随机器所在地变
    // 复制文字、复制链接读进 window.__clip（免费那条路用）
    await ctx.addInitScript(() => { window.__clip = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__clip.push(t); }, write: async (items) => { for (const it of items) window.__clip.push(await (await it.getType('text/plain')).text()); } }, configurable: true }); navigator.canShare = () => false; });
    const page = await ctx.newPage();
    watchBest(page);
    // 断言写死 2026-12 的候选：把「今天」定在 2026-11-30，已过去的日子不当候选（第二轮试用）不影响这些断言
    if (mode !== 'free') await page.clock.setFixedTime(new Date('2026-11-30T10:00:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + '/#/today?d=2026-12-06');
    await page.waitForSelector('.leaf-gz');
    assert((await page.textContent('.leaf-week')).includes('农历十月廿八'), `${name}: 今日黄历 2026-12-06 显示农历十月廿八`);
    assert((await page.textContent('.leaf-gz')).includes('甲寅日'), `${name}: 干支 甲寅日`);
    // 今日页第二批：「最好」只列白天 7–21 点，有「分享这一天」，「为什么」每个时辰一句话
    await page.waitForSelector('.today-share');
    const bestRow = await page.$$eval('.zl-sum > div', (ds) => ds.map((d) => d.textContent).find((t) => t.startsWith('最好')) ?? '');
    assert(!/[子丑寅卯亥]/.test(bestRow.slice(2).replace(/(?:一样是「[^」]+」的，|[子丑寅卯亥、]+时更好，).*/, '') /* 交代哪几个好时辰太早太晚的那半句 */), `${name}: 「最好」只列白天时辰 (${bestRow})`);
    // 1.27.0 起撕页要按每件事的时段看能不能用（多算一会儿），时辰那一块可能比分享按钮晚到：等它出来再数
    await page.waitForSelector('.zl-hours .zl-say', { state: 'attached' });
    assert((await page.$$('.zl-hours .zl-say')).length === 12, `${name}: 「为什么」12 个时辰各一句`);
    await page.screenshot({ path: `${shots}/${name}-today.png`, fullPage: name === 'desktop' });
    if (mode === 'free') {
      await freeFlow(page, name);
      assert(errors.length === 0, `${name}: 页面无脚本错误 ${errors.join(' | ')}`);
      await ctx.close();
      continue;
    }
    await page.goto(base + '/#/pick?e=banjia&m=2027-12'); // 1.34.0（D-0031）：2026-12 叠讲究后只剩 1 天，改看 2027-12（跨年到 2028-01）
    await page.reload();
    // D-0021 第 21 点：「我家」没填也先给通用结论，顶上提示「填了更准」；填好（虚构：1985-06-12 生、大门朝西）保存后按你家重算
    await page.waitForSelector('.alm-jia > summary .alm-jia-empty');
    assert((await page.textContent('.alm-jia > summary')).includes('填生日和房子朝向'), `${name}: 没填「我家」时写明要填什么`);
    await page.waitForSelector('.alm-list li');
    await page.click('.alm-jia > summary');
    await page.fill('.alm-jia-body input[type=date]', '1985-06-12');
    await page.click('.alm-jia-eight >> text="西"'); // 大门朝西＝卯山
    assert(!(await page.$('.alm-toast-inline')), `${name}: 没点「保存」前不重算`);
    await page.click('.alm-jia-ok');
    await page.waitForSelector('.alm-toast-inline');
    assert((await page.textContent('.alm-toast-inline')).includes('已按我家重新算好'), `${name}: 保存后选事区下写一句「已算好」`);
    await page.waitForSelector('.alm-state', { timeout: 3000 }).then(() => console.log('ok -', name, ': 查询中提示出现（会员确认前不弹开通页）')).catch(() => console.log('note -', name, ': 查询中提示未捕捉到（太快）'));
    await page.waitForSelector('.alm-list li');
    // 底部条只在日历和候选列表都滚出屏幕时出现（第二轮试用：别压住日历）
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    // 桌面左栏不再固定高度、栏内滚动（第三轮 F-14：最吉卡、候选被切掉），两栏跟页面一起滚
    // 第三轮 F-13：详情在屏幕上时不出底部条（免得压住理由）；天数看日历上方那一行
    assert(!(await page.$('.alm-bar')), `${name}: 滚到详情时不出底部条`);
    // 天数写在结论卡上（月历上方那行空着）
    const text = () => page.evaluate(() => document.querySelector('.alm-page').textContent.replace(/[\u200b\s]/g, ''));
    const bar = /2027年12月有(\d+)天好日子/.exec(await text());
    assert(bar?.[1] === '4', `${name}: 结论卡写 12 月有 4 天好日子 (${bar?.[0]})`);
    const days = await page.$$eval('.alm-list .d b', (els) => els.map((e) => e.textContent));
    // D-0021 第 7、8 点：同级里说到的书都赞成的排前（8 日），逢月忌、往亡、归忌的排后（1 日）
    // 1.28.0（D-0024 第 2 条，董公细判记票）：12/12 董公说忌→凶，出候选；12/21 董公说宜→次吉，进候选
    // 1.29.0（D-0025 第 14 点及追加）：瘟入日等照三级，1 日出候选；第十二轮回归后入宅周堂只提醒（不降等），24、8 日回到候选：24 日次吉、21 日次吉、8 日平、17 日平
    // 1.30.0（D-0026 第 1 条）：入宅表四离「大忌勿用」，21 日（明天冬至）不能用、出候选：24 日次吉、8 日平、17 日平
    // 1.40.0（D-0035 F03 B）：搬家不动土，叠讲究不再降等，19、31 日回到次吉，四天都是次吉；2 日逢月忌（十一月初五）同级排最后
    assert(days.join(',') === '16,31,19,2', `${name}: 按你家排好坏 16、31、19、2 日 (${days.join(',')})`);
    let s = await selectedState(page);
    assert(s.leafDay === "2" && s.list === "2" && s.hash.includes("d=2027-12-02"), `${name}: 填好「我家」后自动选中结论卡第一行那天（同是次吉里最早的）2 日（月历、列表、详情、地址一致） ${JSON.stringify(s)}`);
    assert(s.verdict && s.verdict.includes('次吉'), `${name}: 详情先说「这一天对搬家入宅：次吉」`);
    await page.$eval('#candidates', (e) => e.scrollIntoView());
    await page.click('.alm-list li:nth-child(2) button');
    await page.waitForFunction(() => document.querySelector('.alm-side .leaf-day')?.textContent === '31'); // 1.40.0：第二个候选是 31 日
    s = await selectedState(page);
    assert(s.list === '31' && s.cell === '2027-12-31', `${name}: 点第二个候选 31 日，月历与详情同步`);
    const more = page.locator('.alm-more', { has: page.locator('.alm-rows') }).first(); // 收着的不止这一处
    await page.waitForTimeout(400); // 同一处连点两下的不算（Feel.tsx）
    await more.locator('summary').first().click();
    await more.locator('.alm-rows dt').first().waitFor();
    assert((await page.$$eval('.alm-rows dt', (e) => e.map((x) => x.textContent))).includes('建除'), `${name}: 展开后看到建除等细节`);
    if (name === 'mobile') await page.screenshot({ path: `${shots}/${name}-pick-detail.png` });
    // 跨月（跨年）：12 月 → 次年 1 月
    await page.click('button[aria-label="下个月"]');
    await page.waitForFunction(() => location.hash.includes('m=2028-01'));
    // 设计复审 g2-A2：这个月只有一天候选、正是「最好」卡那天时，不另列一张列表卡——第一个候选从「最好」卡读
    await page.waitForFunction(() => (document.querySelector('.alm-list h3')?.textContent.includes('2028年1月') || /^1月\d+日/.test(document.querySelector('.alm-rank-row.is-best button b')?.textContent ?? '')) && document.querySelector('.alm-side .leaf-top span')?.textContent.includes('2028年1月'));
    await page.waitForTimeout(300);
    s = await selectedState(page);
    const solo = !(await page.$('#candidates'));
    const janFirst = solo ? await page.$eval('.alm-rank-row.is-best button b', (e) => String(Number(/月(\d+)日/.exec(e.textContent)[1]))) : await page.$$eval('.alm-list .d b', (els) => els.map((e) => e.textContent)[0]);
    assert(s.top && s.top.includes('2028年1月') && s.leafDay === janFirst && (solo ? s.list === null : s.list === janFirst) && s.hash.includes(`d=2028-01-${String(janFirst).padStart(2, '0')}`), `${name}: 跨年到 2028-01 后详情跟着到新月第一个候选 ${janFirst} 日（旧版会停在 12 月 1 日）`);
    // 回到 12 月
    await page.click('button[aria-label="上个月"]');
    await page.waitForFunction(() => location.hash.includes('m=2027-12'));
    await page.waitForFunction(() => document.querySelector('.alm-side .leaf-day')?.textContent === '2');
    s = await selectedState(page);
    assert(s.list === '2', `${name}: 切回 12 月选中 2 日`);
    if (name === 'desktop') await page.screenshot({ path: `${shots}/${name}-pick.png`, fullPage: true });
    if (name === 'mobile') {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${shots}/${name}-pick-top.png` });
    }
    // 婚嫁：换生肖更新候选与分享
    await page.goto(base + '/#/pick?e=jiaqu&m=2027-03');
    await page.reload();
    await page.waitForSelector('select[aria-label="新娘生肖"]');
    await page.selectOption('select[aria-label="新娘生肖"]', '子');
    await page.selectOption('select[aria-label="新郎生肖"]', '寅');
    // 结论卡：等「正在查」过去再读
    const card = async (prev = '') => { await page.waitForFunction((old) => { const t = document.querySelector('.alm-teaser')?.textContent ?? ''; return /2027年3月/.test(t) && t !== old; }, prev); return page.textContent('.alm-teaser'); };
    const a = await card();
    await page.selectOption('select[aria-label="新娘生肖"]', '卯');
    const b = await card(a);
    console.log('ok -', name, ': 婚嫁 2027-03 子/寅:', a.replace(/\u200b/g, '').slice(0, 60), ' → 卯/寅:', b.replace(/\u200b/g, '').slice(0, 60));
    assert(errors.length === 0, `${name}: 页面无脚本错误 ${errors.join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
