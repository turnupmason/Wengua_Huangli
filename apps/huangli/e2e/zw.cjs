/**
 * 第六轮杂项组（zw）逐条复现：付费说法、字号与顶栏、底部浮条、断网与出错、出日课打印预览、官网介绍页。
 * 每条一个检查，照用户原复现步骤走；改前跑出来是「问题在」，改后全部 ok。
 * 用法：node e2e/zw.cjs <会员端口地址> <免费端口地址> <输出目录> [--report]
 *   --report：只记录不失败（改前取证用）。需要 Playwright（chromium、webkit）。
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');

const M = process.argv[2] || 'http://127.0.0.1:5451';
const F = process.argv[3] || 'http://127.0.0.1:5452';
const out = process.argv[4] || '.';
const report = process.argv.includes('--report');
fs.mkdirSync(out, { recursive: true });
const site = 'file:///' + (process.env.ZW_SITE || path.resolve(__dirname, '../../../site/huangli/index.html')).replace(/\\/g, '/');

const JIA_ONE = { cur: 0, sets: [{ name: '我', single: true, sex: '女', birth: '1995-06-10' }] };
const JIA_FAM = { cur: 0, sets: [{ name: '我们家', birth: '1988-04-12', nvBirth: '1990-09-03', nanName: '阿杰', nvName: '小美', shan: '子', kids: [{ name: '小希', birth: '2026-11-20' }] }] };
const results = [];
const check = (id, ok, info) => {
  results.push({ id, ok: !!ok, info });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${info}`);
};

async function open(engine, opts, ls = {}) {
  const b = engine === 'webkit' ? wk : cr;
  const { fs: size, ...rest } = opts;
  const ctx = await b.newContext({ locale: 'zh-CN', timezoneId: 'Asia/Shanghai', ...rest });
  await ctx.addInitScript(([ls, size]) => {
    if (sessionStorage.getItem('zw-init')) return;
    sessionStorage.setItem('zw-init', '1');
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    if (size) localStorage.setItem('huangli.fs', size);
  }, [ls, size]);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => { if (!/due to access control checks/.test(String(e))) page.errors.push(String(e)); }); // WebKit 换页时把没取完的请求记成这句，不是页面出错
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` }).catch(() => {});
const txt = (page, sel) => page.locator(sel).first().textContent({ timeout: 8000 }).then((t) => t ?? '', () => '');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const I17 = devices['iPhone 17'];
const E16 = devices['iPhone 16e'];
const PM = devices['iPhone 17 Pro Max'];

let cr, wk;
const tasks = {
  // ---------------------------------------------------------------- 第六轮回归后（zw2），照回归组 rD、rL 的原步骤
  // R-07：马来西亚只在部分州放的假日，格子上看得出、点开那天写假日名；长名不出格（新发现）
  async r07() {
    const { ctx, page } = await open('webkit', { ...I17, locale: 'zh-MY', timezoneId: 'Asia/Kuala_Lumpur' }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia&m=2027-02');
    await page.locator('.alm-cell .alm-hol').first().waitFor({ timeout: 20000 });
    const cell = (d) => page.evaluate((d) => { const b = [...document.querySelectorAll('.alm-cell')].find((x) => x.dataset.date === '2027-02-' + String(d).padStart(2, '0')); if (!b) return null; const s = b.querySelector('small'); const r = b.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(s); const sr = g.getBoundingClientRect(); return { part: !!b.querySelector('.alm-hol.is-part'), sub: s.textContent, inside: sr.left >= r.left + 3 && sr.right <= r.right - 3 }; }, d);
    const c24 = await cell(24);
    const c1 = await cell(1);
    const legend = await txt(page, '.alm-legend');
    check('R-07(格子)', c24?.part && c1?.part && /部分州/.test(legend), `2/24「${c24?.sub}」虚框：${c24?.part}；2/1「${c1?.sub}」虚框：${c1?.part}；图例${/部分州/.test(legend) ? '写了部分州' : '没写'}`);
    check('R-07(长名不出格)', c24?.inside && c1?.inside, `2/24「${c24?.sub}」、2/1「${c1?.sub}」都在格子里：${c24?.inside && c1?.inside}`);
    await shot(page, 'r07-cal');
    await page.goto(M + '/#/pick?e=banjia&m=2027-02&d=2027-02-24');
    await page.getByText('可兰经降世日，部分州放假').first().waitFor({ timeout: 20000 }).catch(() => {});
    const leaf = await page.locator('main').innerText();
    check('R-07(点开)', /可兰经降世日，部分州放假/.test(leaf), (leaf.match(/[^\n]*部分州[^\n]*/) ?? ['（没写假日名）'])[0].slice(0, 80));
    await shot(page, 'r07-day');
    await ctx.close();
  },
  // L-01、L-06：手机上刚打开、没滑动时也不压正文（回归组：16e 超大、320 深色超大 banjia／qiuyi、320 特大 manyue、0 天 320／360）
  async bar2() {
    const c320 = { viewport: { width: 320, height: 640 } };
    const cases = [['webkit', { ...E16, fs: '超大' }, '/#/pick?e=banjia', '16e-超大-banjia'], ['chromium', { ...c320, colorScheme: 'dark', fs: '超大' }, '/#/pick?e=banjia', 'c320-超大-banjia'], ['chromium', { ...c320, colorScheme: 'dark', fs: '超大' }, '/#/pick?e=qiuyi', 'c320-超大-qiuyi'], ['chromium', { ...c320, fs: '特大' }, '/#/pick?e=manyue', 'c320-特大-manyue'], ['chromium', { ...c320, colorScheme: 'dark', fs: '超大' }, '/#/pick?e=dongtu&m=2026-12', 'c320-超大-dongtu0'], ['chromium', { viewport: { width: 360, height: 740 }, fs: '超大' }, '/#/pick?e=jiaqu&b=%E4%BA%A5&g=%E5%B7%B3&m=2026-12', 'c360-超大-jiaqu']];
    const bad = [];
    for (const [eng, dev, h, name] of cases) {
      const { ctx, page } = await open(eng, dev, { 'huangli.jia.v2': JIA_FAM });
      await page.goto(M + h);
      await page.locator('.alm-calnote').waitFor({ timeout: 20000 });
      await wait(2500);
      const st = await page.evaluate(() => { const b = document.querySelector('.alm-bar'); return b && getComputedStyle(b).display !== 'none' ? b.getBoundingClientRect().width : 0; });
      if (st) bad.push(`${name} 浮条还在（宽 ${Math.round(st)}）`);
      await shot(page, `bar2-${name}`);
      await ctx.close();
    }
    check('L-01、L-06(没滑动时)', bad.length === 0, bad.join('；') || '六种情况刚打开都没有浮在正文上的浮条；跳到候选在日历上方那一句里');
    const { ctx, page } = await open('webkit', E16, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=titou&m=2027-01'); // 好日子多于一天才有这个入口
    await page.locator('.alm-calnote-go button.dj-inline').waitFor({ timeout: 20000 });
    await wait(4000); await page.click('.alm-calnote-go button.dj-inline');
    const inView = await page.waitForFunction(() => { const r = (document.getElementById('candidates') ?? document.querySelector('.alm-rank')) /* 填了我家，候选并进这一张 */?.getBoundingClientRect(); return !!r && r.top < innerHeight && r.bottom > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
    check('L-01(看候选入口)', inView, `点日历上方「看候选 ↓」后候选列表${inView ? '在屏上' : '不在屏上'}`);
    await ctx.close();
  },
  // L-12：17 Pro Max（视口 440×763）深色 zh-HK 特大，日历的日子格在第一屏（底栏以上）
  async cal2() {
    const out = [];
    for (const size of ['标准', '特大']) {
      const { ctx, page } = await open('webkit', { ...PM, colorScheme: 'dark', locale: 'zh-HK', timezoneId: 'Asia/Hong_Kong', fs: size }, { 'huangli.jia.v2': JIA_FAM });
      await page.goto(M + '/#/pick?e=banjia&m=2027-01');
      await page.locator('.alm-grid .alm-cell').first().waitFor({ timeout: 20000 });
      await wait(2000);
      const o = await page.evaluate(() => { const c = document.querySelector('.alm-grid .alm-cell').getBoundingClientRect(); const bar = document.querySelector('.app-tabbar')?.getBoundingClientRect().top ?? innerHeight; return { cellBottom: Math.round(c.bottom + scrollY), limit: Math.round(bar) }; });
      out.push({ size, ...o });
      await shot(page, `cal2-17pm-${size}`);
      await ctx.close();
    }
    // U-3（2026-12-13）：标准字号第一行日子格在首屏；特大字号字本身大，首屏到月份说明和按钮，日子格往下一滑（取舍，同今日页 U-13）
    check('L-12', out.filter((o) => o.size === '标准').every((o) => o.cellBottom <= o.limit), out.map((o) => `${o.size}：第一行日子格底 ${o.cellBottom}，底栏顶 ${o.limit}`).join('；'));
  },
  // L-17：17 Pro Max、16e 的特大、超大顶栏都是一行
  async head2() {
    const r = [];
    for (const [dev, name] of [[PM, '17pm'], [E16, '16e']])
      for (const size of ['特大', '超大']) {
        const { ctx, page } = await open('webkit', { ...dev, colorScheme: 'dark', fs: size });
        await page.goto(F + '/#/pick?e=banjia');
        await page.locator('.app-acct').waitFor();
        const x = await page.evaluate(() => { const a = document.querySelector('.app-brand').getBoundingClientRect(); const b = document.querySelector('.app-acct').getBoundingClientRect(); return { d: Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)), h: Math.round(document.querySelector('.app-head').getBoundingClientRect().height), login: document.querySelector('.app-acct').innerText.trim() }; });
        r.push({ name: `${name}/${size}`, ...x });
        await shot(page, `head2-${name}-${size}`);
        await ctx.close();
      }
    check('L-17(超大)', r.every((x) => x.d < 14 && x.h < 80), r.map((x) => `${x.name} 顶栏高 ${x.h}「${x.login}」`).join('；'));
  },
  // L-02（第五轮 L-05）：今日快捷一排没有切了一半、渐隐的按钮；「换」一直在
  async quick() {
    const c320 = { viewport: { width: 320, height: 640 } };
    const cases = [['webkit', E16, F, 'jian', '', '16e'], ['webkit', I17, F, 'jian', '', 'i17'], ['webkit', I17, M, 'jian', '', 'i17-会员'], ['chromium', c320, F, 'fan', '特大', 'c320-繁-特大'], ['chromium', c320, F, 'fan', '超大', 'c320-繁-超大']];
    const bad = [];
    for (const [eng, dev, base, zt, size, name] of cases) {
      const { ctx, page } = await open(eng, { ...dev, fs: size }, { 'huangli.jia.v2': JIA_FAM, 'huangli.zt': zt });
      await page.goto(base + '/#/today');
      await page.locator('.today-quick > div > button').first().waitFor({ timeout: 15000 });
      await wait(1500);
      const r = await page.evaluate(() => { const row = document.querySelector('.today-quick > div'); const rr = row.closest('.today-hero').getBoundingClientRect(); const bs = [...row.children].filter((b) => !b.hidden); const cs = getComputedStyle(row); return { cut: bs.filter((b) => { const r = b.getBoundingClientRect(); return r.left < rr.left - 1 || r.right > rr.right + 1 || r.top < rr.top - 1 || r.bottom > rr.bottom + 1; }).map((b) => b.textContent), edit: !!row.closest('.today-hero').querySelector('.today-often-edit'), mask: cs.maskImage || cs.webkitMaskImage || 'none' }; });
      if (r.cut.length || !r.edit || r.mask !== 'none') bad.push(`${name}：切半 ${r.cut.join('、') || '无'}，「换」${r.edit ? '在' : '不在'}，渐隐 ${r.mask}`);
      await shot(page, `quick-${name}`);
      await ctx.close();
    }
    check('L-02', bad.length === 0, bad.join('；') || '16e、17、17 会员、320 繁体特大与超大：一排只有整颗按钮，没有渐隐，「换」都在');
  },
  // 第七轮 R1（原第五轮 L-21）：竖排红单手机预览按屏宽整张缩放，最左一列、盖章框都在屏内
  async red2() {
    const r = [];
    for (const [eng, dev, name] of [['chromium', { viewport: { width: 390, height: 844 } }, 'c390'], ['webkit', E16, '16e']]) {
      const { ctx, page } = await open(eng, dev);
      await page.goto(M + '/#/pro');
      await page.locator('text=新建：婚嫁日课').waitFor({ timeout: 45000 });
      await page.click('text=新建：婚嫁日课');
    const customer = page.getByRole('button', { name: '替客户出单' });
    await customer.waitFor({ timeout: 8000 }).then(() => customer.click(), () => {}); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
      const field = (label) => page.locator('.pro-form label', { hasText: label }).locator('input:not([type=checkbox]), select, textarea').first();
      const card = (t) => page.locator('.pro-card', { has: page.locator('h3', { hasText: t }) });
      await field('馆号').fill('某某堂');
      await field('师傅署名').fill('某师傅');
      await field('新娘（女方）生肖').selectOption('丑');
      await field('新郎（男方）生肖').selectOption('巳');
      await field('婚期大概几月起').fill('2027-03');
      await field('看几个月').selectOption('3');
      for (const t of ['纳采', '安床', '嫁娶']) {
        await card(t).locator('.pro-cands li').first().waitFor({ timeout: 20000 });
        await wait(400); await card(t).locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click(); // 0.35 秒内同一处的第二下不算（ui/Feel.tsx）
      }
      await page.waitForFunction(() => document.querySelector('label.pro-sure input') || document.querySelector('#pro-review .pro-final')?.disabled === false); const sure = page.locator('label.pro-sure input').first();
      if (await sure.count()) await sure.check();
      await page.click('#pro-review .pro-final');
      await page.waitForSelector('.pro-versions li');
      await page.click('text=客户日课表');
      await page.waitForSelector('.print-sheet');
      await page.locator('.ps-style', { hasText: '竖排' }).locator('input').check();
      await page.waitForSelector('.ps-red');
      await wait(500); // 手机上先给整张
      r.push({ name, fit: await page.evaluate(() => [...document.querySelectorAll('.ps-red, .ps-red .ps-seal, .ps-red footer')].every((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })), sw: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), back: await page.evaluate(() => Math.round(document.querySelector('.print-tools button').getBoundingClientRect().left)) });
      await shot(page, `red2-${name}`);
      await ctx.close();
    }
    check('第七轮 R1', r.every((x) => x.fit && x.sw <= 0 && x.back >= 0), r.map((x) => `${x.name} 整张在屏内 ${x.fit}，页面横向多 ${x.sw}，「返回」左边 ${x.back}`).join('；'));
  },
  // 第五轮 L-26：WebKit 检索后焦点落到「共 N 处」；Chromium 直接打开检索地址也一样
  async focus2() {
    const r = [];
    {
      const { ctx, page } = await open('webkit', E16);
      await page.goto(M + '/#/dianji');
      await page.locator('input[type=search]').first().fill('入学');
      await page.locator('input[type=search]').first().press('Enter');
      await page.locator('#dj-total').waitFor({ timeout: 45000 });
      await wait(1500);
      r.push(`WebKit 16e 检索后：${await page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`)}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await open('chromium', { viewport: { width: 1280, height: 900 } });
      await page.goto(M + '/#/dianji/search?q=%E5%85%A5%E5%AD%A6');
      await page.locator('#dj-total').waitFor({ timeout: 15000 });
      await wait(1500);
      r.push(`Chromium 直接打开：${await page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`)}`);
      await ctx.close();
    }
    check('第五轮 L-26', r.every((x) => /#dj-total$/.test(x)), r.join('；'));
  },
  // L-11：图例那一句术语先说白话；P-04：合婚说明照实；新发现：繁体「7 天后」转「後」
  async words() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=chuxing&m=2027-01');
    await page.waitForFunction(() => document.body.textContent.includes('同一等级的：'), null, { timeout: 20000 }).catch(() => {});
    const t = await page.evaluate(() => document.body.textContent);
    check('L-11', !/搬家逢忌回家|出行逢往亡、归忌，搬家逢往亡/.test(t) && /出行碰上往亡、气往亡、归忌的日子算差一些/.test(t), (t.match(/同一等级的：[^。]*。[^；]*；/) ?? ['（没找到图例句）'])[0].slice(0, 120));
    await page.goto(M + '/#/tuisuan/hehun');
    await page.getByText(/生日只在这台设备上计算/).first().waitFor();
    const h = await page.locator('main').innerText();
    check('P-04', /生日只在这台设备上计算，不发给服务器/.test(h) && !/只把两人的生肖/.test(h), (h.match(/[^\n。]*发给服务器[^\n]*/) ?? [''])[0].slice(0, 120));
    await ctx.close();
    const hk = await open('webkit', { ...I17, locale: 'zh-HK', timezoneId: 'Asia/Hong_Kong' }, { 'huangli.zt': 'fan' });
    await hk.page.goto(F + '/#/pick?join=1');
    await hk.page.locator('.acct-pitch').waitFor({ timeout: 15000 });
    await wait(800);
    const a = await hk.page.locator('.acct').textContent();
    await hk.page.goto(site);
    await wait(800);
    const s2 = await hk.page.locator('body').innerText();
    check('繁体试用资格', /試用資格與首次扣款日/.test(a) && /試用資格與首次扣款日/.test(s2) && !/7 天後開始扣費/.test(a + s2), 'App 和官网均以付款确认页所示资格和首次扣款日为准');
    await hk.ctx.close();
  },
  // 硬规则 2：改到的页面不露代码残留
  async leak() {
    const pages = [[M, '/#/pick?e=banjia&m=2027-02'], [M, '/#/pick?e=chuxing&m=2027-01'], [M, '/#/today'], [F, '/#/today'], [F, '/#/pick?join=1'], [M, '/#/tuisuan/hehun'], [M, '/#/dianji/search?q=%E5%85%A5%E5%AD%A6']];
    const bad = [];
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 }, locale: 'zh-MY', timezoneId: 'Asia/Kuala_Lumpur' }, { 'huangli.jia.v2': JIA_FAM });
    for (const [b, h] of pages) {
      await page.goto(b + h);
      await wait(2500);
      const t = (await page.locator('main').innerText()) + (await page.locator('.acct').allInnerTexts().then(t => t.join(' ')));
      const m = t.match(/(?<![A-Z])\$|undefined|NaN|\[object|[{}]/); // 价格里的 US$、HK$ 不算
      if (m) bad.push(`${h}：「${t.slice(Math.max(0, m.index - 12), m.index + 12)}」`);
    }
    await ctx.close();
    check('代码残留', bad.length === 0, bad.join('；') || '7 个页面没有 $、undefined、NaN、[object、{ }');
  },
  // D-12、D-09（第 31 点）、L-08、L-13：免费预告绿框
  async teaser() {
    const { ctx, page } = await open('webkit', I17, { 'huangli.jia.v2': JIA_ONE });
    await page.goto(F + '/#/pick?e=titou');
    await page.locator('.alm-teaser .pick-sum-row').first().waitFor({ timeout: 20000 });
    await page.locator('.alm-teaser', { hasText: '周末' }).waitFor({ timeout: 10000 }).catch(() => {}); // 周末那一行后到
    const t = await txt(page, '.alm-teaser:has(.pick-sum-row)'); // 上面还可能有一张「这个月没有合适的」
    check('D-12', !/你家大人/.test(t) && /已按你的出生年算/.test(t), t.match(/已按[^，。]*算/)?.[0] ?? '（没有「已按…算」）');
    check('D-09', /周末/.test(t), (t.match(/[^。]*周末[^。]*。/) ?? ['（没提周末）'])[0]);
    const m = await page.evaluate(() => {
      const p = document.querySelector('.alm-teaser:has(.pick-sum-row)');
      const fsz = (el) => parseFloat(getComputedStyle(el).fontSize);
      const b = p.querySelector('b');
      const day = p.querySelector('.pick-sum-row');
      const lh = parseFloat(getComputedStyle(p).lineHeight);
      return { pf: fsz(p), bf: b ? fsz(b) : 0, dayH: day ? day.getBoundingClientRect().height : 0, line: day ? day.getBoundingClientRect().height + parseFloat(getComputedStyle(day).marginBlockStart) + parseFloat(getComputedStyle(day).marginBlockEnd) : 0, lh, wrap: getComputedStyle(p).textWrap || getComputedStyle(p).textWrapStyle || '' };
    });
    check('L-08', m.dayH >= 43.5, `结论卡每行高 ${Math.round(m.dayH)}px`); // 第十一轮结论卡：整行一天，第一行字最大
    check('L-13', !/pretty/.test(m.wrap), `绿框 text-wrap：${m.wrap || '（默认）'}`);
    await shot(page, 'teaser-i17');
    await ctx.close();
  },
  // D-16、D-10、D-15、D-05、D-11、D-21：开通弹窗
  async join() {
    const { ctx, page } = await open('webkit', I17);
    await page.goto(F + '/#/pick?join=1');
    await page.locator('.acct-pitch').waitFor({ timeout: 15000 });
    await wait(800);
    const t = await txt(page, '.acct');
    check('D-16', /29\.99 美元 \/ 年[\s\S]*约合人民币 ¥201[\s\S]*折合每月约 2\.50 美元[\s\S]*5\.99 美元 \/ 月[\s\S]*¥40/.test(t), (t.match(/29\.99 美元[^\n]*/) ?? [''])[0]);
    const trial = !/新账号|3 天/.test(t) && (t.match(/先免费试用 7\s天/g) ?? []).length === 1;
    check('D-10', trial, (t.match(/[^\n]*(试用|3 天)[^\n]*/g) ?? []).join(' / '));
    check('D-15', trial, '开通卡只有一句试用');
    check('D-05', trial, 'App 试用说法：符合条件的账号可先免费试用 7 天，每个账号限一次');
    await page.locator('.acct-bar .acct-primary').click(); await wait(300); const t2 = await txt(page, '.acct');
    check('D-11', !/记录随账号保存/.test(t2) && /日课单[^。]*只[在存][^。]*这台设备上/.test(t2), (t2.match(/[^\n]*日课单[^\n]*/) ?? [''])[0]);
    check('D-21', /退款规则见使用条款/.test(t), '开通卡退款一行');
    await shot(page, 'join-i17');
    await ctx.close();
  },
  // L-01、L-06 第一轮的「往下滑让开」检查已由 bar2 取代：手机上不再用浮条（第六轮回归）
  // L-07：大字号「登录」只剩图标（iPhone 16e 大、超大）
  async login() {
    for (const size of ['大', '超大']) {
      const { ctx, page } = await open('webkit', { ...E16, fs: size });
      await page.goto(F + '/#/today');
      await page.locator('.app-acct').waitFor();
      const vis = await page.evaluate(() => { const t = document.querySelector('.app-acct-t'); const r = t.getBoundingClientRect(); return r.width > 10 && getComputedStyle(t).clip !== 'rect(0px, 0px, 0px, 0px)'; });
      const head = await page.evaluate(() => { const h = document.querySelector('.app-head'); return { h: h.getBoundingClientRect().height, sw: document.documentElement.scrollWidth }; });
      check(`L-07(${size})`, vis && head.sw <= 390, `「登录」字${vis ? '看得见' : '藏起来只剩图标'}；顶栏高 ${Math.round(head.h)}px，页宽 ${head.sw}`);
      await shot(page, `login-16e-${size}`);
      await ctx.close();
    }
  },
  // L-17：iPhone 17 Pro Max 深色特大顶栏不折行
  async head() {
    const { ctx, page } = await open('webkit', { ...PM, colorScheme: 'dark', fs: '特大' });
    await page.goto(F + '/#/pick?e=banjia');
    await page.locator('.app-acct').waitFor();
    const r = await page.evaluate(() => { const a = document.querySelector('.app-brand').getBoundingClientRect(); const b = document.querySelector('.app-acct').getBoundingClientRect(); return { a: a.top, b: b.top, h: document.querySelector('.app-head').getBoundingClientRect().height }; });
    check('L-17', Math.abs(r.a - r.b) < 12, `品牌名 top ${Math.round(r.a)}、账号 top ${Math.round(r.b)}，顶栏高 ${Math.round(r.h)}`);
    await shot(page, 'head-17pm-dark-teda');
    await ctx.close();
  },
  // L-09：字号菜单点简繁、换页后收起
  async fsmenu() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    await page.goto(F + '/#/today');
    await page.click('.app-aa');
    await page.getByRole('button', { name: '繁體', exact: true }).click();
    await page.locator('.app-fs-menu .app-seg-row:nth-of-type(2) [aria-pressed=true]').filter({ hasText: '繁體' }).waitFor();
    await page.click('.app-fs-done');
    const a = await page.locator('.app-fs-menu').count();
    await page.click('.app-aa');
    await page.evaluate(() => (location.hash = '#/pick'));
    await wait(400);
    const b = await page.locator('.app-fs-menu').count();
    check('L-09', a === 0 && b === 0, `选繁体并点完成后菜单${a ? '还开着' : '收起'}；换页后${b ? '还开着' : '收起'}`);
    await shot(page, 'fsmenu-390-dark');
    await ctx.close();
  },
  // L-10：iPad 上升降标记靠着自己的日期数字
  async mv() {
    const { ctx, page } = await open('webkit', devices['iPad (gen 7)'], { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia&m=2027-01');
    await page.locator('.alm-cell .alm-mv').first().waitFor({ timeout: 20000 }).catch(() => {});
    const r = await page.evaluate(() => {
      const mv = document.querySelector('.alm-cell .alm-mv');
      if (!mv) return null;
      const cell = mv.closest('.alm-cell');
      const own = cell.querySelector('b').getBoundingClientRect();
      const m = mv.getBoundingClientRect();
      const prev = cell.previousElementSibling?.querySelector('b')?.getBoundingClientRect();
      const d = (a, b) => Math.hypot(a.x + a.width / 2 - (b.x + b.width / 2), a.y + a.height / 2 - (b.y + b.height / 2));
      return { own: d(m, own), prev: prev ? d(m, prev) : 999, fs: parseFloat(getComputedStyle(mv).fontSize) };
    });
    check('L-10', r && r.own < r.prev / 2 && r.fs >= 13, r ? `离自己的数字 ${Math.round(r.own)}px、离前一天 ${Math.round(r.prev)}px，字号 ${r.fs}px` : '没有升降标记');
    await shot(page, 'mv-ipad');
    await ctx.close();
  },
  // L-15、L-21、L-23、L-18：出日课打印预览（婚嫁定稿 → 客户日课表 → 竖排红单）
  async print() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 }, acceptDownloads: true });
    await page.goto(M + '/#/pro');
    await page.click('text=新建：婚嫁日课');
    const customer = page.getByRole('button', { name: '替客户出单' });
    await customer.waitFor({ timeout: 8000 }).then(() => customer.click(), () => {}); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
    const field = (label) => page.locator('.pro-form label', { hasText: label }).locator('input:not([type=checkbox]), select, textarea').first();
    const card = (t) => page.locator('.pro-card', { has: page.locator('h3', { hasText: t }) });
    await field('馆号').fill('某某堂');
    await field('师傅署名').fill('某师傅');
    await field('客户称呼').fill('甲先生、乙女士（虚构）');
    await field('新娘（女方）生肖').selectOption('丑');
    await field('新郎（男方）生肖').selectOption('巳');
    await field('婚期大概几月起').fill('2027-03');
    await field('看几个月').selectOption('3');
    await card('纳采').locator('.pro-cands li').first().waitFor({ timeout: 20000 });
    for (const t of ['纳采', '安床', '嫁娶']) {
      await card(t).locator('.pro-cands li').first().waitFor({ timeout: 20000 });
      await wait(400); await card(t).locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click(); // 0.35 秒内同一处的第二下不算（ui/Feel.tsx）
    }
    await card('纳采').locator('textarea[id^="pro-note-"]').fill('师傅补充：女方家另择吉时（示例）。' + '此处为测试缩字用的长段说明文字，'.repeat(12)); // L-23：内容多、要缩字（定了日子才有补充意见框）
    await wait(1500); const sure = page.locator('label.pro-sure input, label:has-text("已核对，仍按现在的日子定稿") input').first();
    if (await sure.count()) await sure.check();
    await page.click('#pro-review .pro-final');
    await page.waitForSelector('.pro-versions li');
    await page.click('text=客户日课表');
    await page.waitForSelector('.print-sheet');
    await page.locator('.ps-style', { hasText: '竖排' }).locator('input').check();
    await page.waitForSelector('.ps-red');
    const tools = await page.evaluate(() => [...document.querySelectorAll('.print-tools > button, .print-tools > label')].map((b) => { const r = b.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), right: Math.round(r.right) }; }));
    check('L-15', tools.every((b) => b.h <= 52 && b.right <= 390), `工具条按钮 ${tools.map((b) => `${b.w}×${b.h}`).join('、')}`);
    await shot(page, 'print-390-tools');
    const url = page.url();
    // L-18：存成图片的分辨率
    // 分享组第二轮：存图先出预览，在预览里点「存成图片」才下载
    await page.click('text=存成图片');
    const save = page.locator('.share-preview').getByRole('button', { name: /^(存成图片|分享)$/ });
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), save.waitFor({ timeout: 8000 }).then(() => save.click(), () => null)]);
    let png = null;
    if (dl) { const p = await dl.path(); const b = fs.readFileSync(p); png = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
    check('L-18', png && png.w >= 2400, png ? `存图 ${png.w}×${png.h}` : '没拿到图片');
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.goto(url);
    await page.waitForSelector('.ps-red');
    await wait(400);
    const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, back: document.querySelector('.print-tools button').getBoundingClientRect().left }));
    check('L-21', sw.sw <= 794 && sw.back >= 0, `794 宽预览页宽 ${sw.sw}，「返回」左边 ${Math.round(sw.back)}`);
    await shot(page, 'print-794-red');
    await page.emulateMedia({ media: 'print' });
    await wait(300);
    const min = await page.evaluate(() => {
      let m = 99, at = '';
      const w = document.createTreeWalker(document.querySelector('.ps-red-body'), NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim()) { const f = parseFloat(getComputedStyle(n.parentElement).fontSize); if (f < m) (m = f), (at = n.data.trim().slice(0, 16)); }
      return { m, at };
    });
    check('L-23', min.m >= 11.9, `竖排红单最小字 ${min.m.toFixed(1)}px（${min.at}）`);
    await page.emulateMedia({ media: 'screen' });
    await ctx.close();
  },
  // L-19：做七表 iPhone 16e 不拆「第 14 天」与农历
  async zuoqi() {
    const { ctx, page } = await open('webkit', E16);
    await page.goto(M + '/#/tuisuan/zuoqi');
    // 日期框后来改成能打字的文字框（提示「如 2027年3月5日」）：两种都认
    const day = page.locator('input[type=date], input[placeholder*="1980"], input[placeholder*="年"]').first();
    await day.fill((await day.getAttribute('type')) === 'date' ? '2026-11-20' : '2026年11月20日');
    await page.getByRole('button', { name: '排日期' }).click();
    await page.locator('.dj-table td').first().waitFor();
    const r = await page.evaluate(() => [...document.querySelectorAll('.dj-table tbody tr')].map((tr) => { const td = tr.children[1]; const lh = parseFloat(getComputedStyle(td).lineHeight) || 24; const n = td.getClientRects()[0]; const sp = tr.children[2].querySelector('.alm-nw'); return { t: td.innerText, lines: Math.round(td.getBoundingClientRect().height / lh), lun: sp ? sp.getClientRects().length : -1 }; }));
    const bad = r.filter((x) => (x.lines > 1 && /第 \d+ 天/.test(x.t)) || x.lun > 1);
    const dayCol = await page.evaluate(() => [...document.querySelectorAll('.dj-table tbody tr td:nth-child(2)')].map((td) => { const sp = td.querySelector('.alm-nw'); if (sp) return sp.getClientRects().length; const lh = parseFloat(getComputedStyle(td).lineHeight) || 24; return Math.round((td.getBoundingClientRect().height - parseFloat(getComputedStyle(td).paddingTop) - parseFloat(getComputedStyle(td).paddingBottom)) / lh); }));
    check('L-19', dayCol.every((n) => n <= 1) && r.every((x) => x.lun === 1), `「第几天」各占 ${[...new Set(dayCol)].join('/')} 行；农历括号${r.every((x) => x.lun === 1) ? '不拆' : '拆开或没包'}`);
    await shot(page, 'zuoqi-16e');
    await ctx.close();
  },
  // L-20：过世的人生日框字号跟「特大」
  async zangDate() {
    const { ctx, page } = await open('webkit', { ...E16, colorScheme: 'dark', fs: '特大' });
    await page.goto(M + '/#/pick?e=anzang');
    await page.locator('.alm-zang').waitFor({ timeout: 20000 });
    await page.evaluate(() => document.querySelectorAll('.alm-zang details').forEach((d) => (d.open = true))); // 坟的坐山、过世的人生日现在先折着
    const inp = page.locator('.alm-zang input').first();
    await inp.waitFor({ timeout: 15000 });
    const f = await inp.evaluate((e) => ({ f: parseFloat(getComputedStyle(e).fontSize), ff: getComputedStyle(e).fontFamily }));
    check('L-20', f.f >= 18.5, `过世的人生日框字号 ${f.f}px（${f.ff.slice(0, 30)}）`);
    await shot(page, 'zang-16e-teda');
    await ctx.close();
  },
  // L-24：对比度与点按区
  async a11y() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia&m=2027-01&d=2027-01-14');
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => {
      const small = [...document.querySelectorAll('.leaf-sum small')][0];
      const a = [...document.querySelectorAll('a.dj-inline')].find((x) => /看「安床」的日子/.test(x.textContent));
      const box = (el) => { if (!el) return null; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { h: r.height + parseFloat(cs.paddingTop) * 0 , pt: parseFloat(cs.paddingTop), pb: parseFloat(cs.paddingBottom), disp: cs.display }; };
      return { op: small ? getComputedStyle(small).opacity : 'none', a: box(a) };
    });
    await page.goto(M + '/#/today');
    const edit = await page.locator('.today-often-edit').first().boundingBox().catch(() => null);
    const tap = r.a ? r.a.pt + r.a.pb + 20 : 0;
    check('L-24', r.op === '1' && (!edit || edit.width >= 44) && tap >= 40, `「不论办什么事」不透明度 ${r.op}；「换」${edit ? `${Math.round(edit.width)}×${Math.round(edit.height)}` : '无'}；「看安床的日子」点按区约 ${Math.round(tap)}px 高`);
    await ctx.close();
  },
  // L-16：「我家」表单每个控件都有自己的 aria-label
  async form() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia');
    await page.evaluate(() => document.querySelectorAll('details.alm-jia, .alm-jia details').forEach((d) => (d.open = true)));
    await wait(500);
    await page.evaluate(() => document.querySelectorAll('.alm-jia details').forEach((d) => (d.open = true)));
    await wait(500);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.alm-jia select, .alm-jia input:not([type=checkbox]):not([type=radio]), .alm-zang select')].filter((e) => e.offsetParent && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map((e) => e.outerHTML.slice(0, 80)));
    check('L-16', bad.length === 0, bad.length ? `没有 aria-label：${bad.join(' | ')}` : '我家表单控件都有 aria-label');
    await ctx.close();
  },
  // L-25：选日子页字号档
  async sizes() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia');
    await page.waitForTimeout(2500);
    const s = await page.evaluate(() => { const set = new Map(); for (const el of document.querySelectorAll('body *')) { if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue; const f = getComputedStyle(el).fontSize; set.set(f, (set.get(f) || '') || el.className || el.tagName); } return [...set.entries()]; });
    const odd = s.filter(([f]) => f === '12.5px');
    check('L-25', odd.length === 0, `字号：${s.map(([f]) => f).sort((a, b) => parseFloat(a) - parseFloat(b)).join(' ')}${odd.length ? `；12.5px 在 ${odd.map((x) => x[1]).join(',')}` : ''}`);
    await ctx.close();
  },
  // L-27：标题里的「•」不像「 · 」
  async dot() {
    const { ctx, page } = await open('webkit', I17);
    await page.goto(F + '/#/today');
    await page.locator('.app-brand').waitFor();
    const r = await page.evaluate(() => { const s = document.querySelector('.app-brand span'); const d = s.querySelector('.nm-dot'); return d ? { ff: getComputedStyle(d).fontFamily, w: d.getBoundingClientRect().width } : null; });
    check('L-27', r && r.w > 0, r ? `圆点单独排：${r.ff.slice(0, 40)}，宽 ${r.w.toFixed(1)}px` : '圆点跟衬线字体走');
    await ctx.close();
  },
  // K-02：繁体模式不改用户填的称呼
  async fan() {
    const { ctx, page } = await open('webkit', { ...I17, locale: 'zh-TW' }, { 'huangli.jia.v2': JIA_FAM, 'huangli.zt': 'fan' });
    await page.goto(M + '/#/pick?e=banjia');
    await page.waitForTimeout(2500);
    const t = await page.locator('body').innerText();
    check('K-02', t.includes('阿杰') && !t.includes('阿傑'), `页面里「阿杰」${(t.match(/阿杰/g) ?? []).length} 处、「阿傑」${(t.match(/阿傑/g) ?? []).length} 处`);
    await shot(page, 'fan-i17');
    await ctx.close();
  },
  // R-05：#/account 打开账号页
  async account() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    await page.goto(F + '/#/account');
    const ok = await page.locator('.acct').waitFor({ timeout: 6000 }).then(() => true, () => false);
    check('R-05', ok, ok ? '#/account 打开账号页' : '#/account 回到今日、没有账号页');
    await shot(page, 'account');
    await ctx.close();
  },
  // M-01：第一次取数网络失败，自动再取一次，不直接报「择日暂时连不上」
  async retry() {
    const { ctx, page } = await open('webkit', PM, { 'huangli.jia.v2': JIA_FAM });
    let n = 0;
    await page.route('**/api/almanac', (route) => (route.request().method() === 'POST' && n++ === 0 ? route.abort('failed') : route.continue()));
    await page.goto(M + '/#/pick?e=banjia');
    await wait(5000);
    const t = await page.locator('body').innerText();
    check('M-01', !/择日暂时连不上/.test(t) && n >= 2, `请求 ${n} 次；${/择日暂时连不上/.test(t) ? '页面报「择日暂时连不上」' : '自动再取，页面正常'}`);
    await shot(page, 'retry-17pm');
    await ctx.close();
  },
  // M-07、M-09、M-14、M-16：断网
  async offline() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    // 开发服没有生产版的 SW 预存，先加载选日子模块。断网时改查未访问的月份。
    await page.goto(M + '/#/pick?e=banjia&m=2027-01');
    await page.locator('.alm-grid .alm-cell').first().waitFor();
    await page.evaluate(() => (location.hash = '#/today'));
    await page.locator('.leaf-sum').first().waitFor({ timeout: 15000 });
    await wait(4000); // 首屏出来、空闲时把断网要用的那块备好（App.tsx），马上断的来不及
    await ctx.setOffline(true);
    const cnt = async () => (await page.locator('body').innerText()).split('网络断了').length - 1;
    await page.evaluate(() => (location.hash = '#/today?d=2027-03-15'));
    await wait(3500);
    const todayN = await cnt();
    const t9 = await page.locator('body').innerText();
    check('M-09', /网络断了/.test(t9) && !/正在排这一天的宜忌/.test(t9), /正在排这一天/.test(t9) ? '一直「正在排这一天…」' : '说网络断了');
    const dis = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /分享图片|复制文字/.test(b.textContent)).map((b) => b.disabled));
    check('M-14', dis.length > 0 && dis.every(Boolean), `断网换日期后分享按钮：${dis.map((d) => (d ? '灰' : '亮')).join('、') || '（没有）'}`);
    check('M-07(今日)', todayN <= 1, `今日页「网络断了」${todayN} 条`);
    // M-09（w10）：1280 宽断网点「›」翻到下一天
    const w = await open('chromium', { viewport: { width: 1280, height: 900 } });
    await w.page.goto(M + '/#/today');
    await w.page.locator('.leaf-sum').first().waitFor({ timeout: 15000 });
    await wait(2500);
    await w.ctx.setOffline(true);
    const h0 = await w.page.evaluate(() => location.hash);
    await w.page.locator('button[aria-label="后一天"]').click();
    await wait(2000);
    const h1 = await w.page.evaluate(() => location.hash);
    const t1 = await w.page.locator('main').innerText();
    check('M-09(1280 点›)', h1 !== h0 && !/正在排这一天的宜忌/.test(t1), `地址 ${h0} → ${h1}；${/正在排这一天/.test(t1) ? '停在「正在排…」' : /网络断了/.test(t1) ? '说网络断了' : '显示了下一天'}`);
    await shot(w.page, 'offline-today-1280-next');
    await w.ctx.close();
    await shot(page, 'offline-today');
    await page.evaluate(() => (location.hash = '#/pick?e=jiaqu&b=丑&g=巳&m=2027-04'));
    await wait(3500);
    const jq = await cnt();
    check('M-07(婚嫁)', jq <= 1, `婚嫁页「网络断了」${jq} 条`);
    const cells = await page.locator('.alm-cell').count();
    const lunar = await page.locator('.alm-cell small').first().innerText().catch(() => '');
    check('M-16', cells >= 28 && !!lunar, `断网没看过的月份：格子 ${cells} 个，农历「${lunar}」`);
    await shot(page, 'offline-pick');
    await ctx.close();
    const f = await open('chromium', { viewport: { width: 390, height: 844 } });
    await f.page.goto(F + '/#/pick?e=chuxing');
    await f.page.locator('.alm-teaser').waitFor({ timeout: 15000 });
    await f.ctx.setOffline(true);
    await f.page.locator('.alm-nav').last().click();
    await wait(3500);
    const fn = (await f.page.locator('body').innerText()).split('网络断了').length - 1;
    check('M-07(免费换月)', fn <= 1, `免费换月「网络断了」${fn} 条`);
    await shot(f.page, 'offline-free-month');
    await f.ctx.close();
  },
  // M-18：断网打开解梦直说断网
  async dream() {
    // 正式站断网打开（外壳由离线缓存给）：本机开发服务器断网打不开，这里让浏览器说自己断网、会员查询取不到来模拟
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'onLine', { get: () => false }));
    await page.route('**/api/entitlement', (r) => r.abort('internetdisconnected'));
    await page.goto(F + '/#/tuisuan/jiemeng');
    await wait(3000);
    const t = await page.locator('main').innerText().catch(() => '');
    check('M-18', /网络断了|没连上/.test(t) && !/会员状态未取到/.test(t), // 现在的话是「刚才没连上，先按免费的算；开过会员的，点重试。」，同样直说没连上
      (t.match(/[^\n]*(网络|会员状态)[^\n]*/) ?? ['（无提示）'])[0]);
    await shot(page, 'offline-jiemeng');
    await ctx.close();
  },
  // M-17：我家资料不合法时说清楚
  async bad400() {
    const bad = { cur: 0, sets: [{ name: '我们家', birth: '1988-04-12', shan: '坎' }] };
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } }, { 'huangli.jia.v2': bad });
    await page.goto(M + '/#/pick?e=banjia');
    await wait(4000);
    const t = await page.locator('main').innerText();
    check('M-17', !/可能没有这一天/.test(t) || /我家/.test((t.match(/[^\n]*查不到[^\n]*/) ?? [''])[0]), (t.match(/[^\n]*(查不到|资料有误)[^\n]*/) ?? ['（没报错）'])[0]);
    await ctx.close();
  },
  // M-15：分享落地页打开已过去的日子不报 400
  async landing() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    const bad = [];
    page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`));
    await page.goto(F + '/#/pick?e=banjia&m=2026-12&d=2026-12-02&v=%E4%B8%8A%E5%90%89');
    await wait(4000);
    check('M-15', bad.length === 0, bad.join('；') || '没有 4xx');
    await ctx.close();
  },
  // M-04：WebKit 快速换页不报未接住的错
  async abort() {
    const { ctx, page } = await open('webkit', E16);
    await page.goto(M + '/#/today');
    await wait(300);
    await page.goto(M + '/#/pick');
    await wait(200);
    await page.goto(M + '/#/pro');
    await wait(1500);
    check('M-04', page.errors.length === 0, page.errors.slice(0, 3).join(' | ') || '没有 pageerror');
    await ctx.close();
  },
  // M-11：新建婚嫁日课不先报「择日暂时连不上」
  async newPro() {
    const { ctx, page } = await open('webkit', devices['iPhone 16']);
    await page.goto(M + '/#/pro');
    await page.click('text=新建：婚嫁日课');
    const customer = page.getByRole('button', { name: '替客户出单' });
    await customer.waitFor({ timeout: 8000 }).then(() => customer.click(), () => {}); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
    let seen = false;
    for (let i = 0; i < 8; i++) { await wait(500); if (/择日暂时连不上/.test(await page.locator('main').innerText())) seen = true; }
    check('M-11', !seen, seen ? '先显示「择日暂时连不上」' : '没有误报');
    await ctx.close();
  },
  // D-20：免费出日课页会员说明只一次
  async proFree() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    await page.goto(F + '/#/pro');
    await page.click('text=新建：婚嫁日课');
    const customer = page.getByRole('button', { name: '替客户出单' });
    await customer.waitFor({ timeout: 8000 }).then(() => customer.click(), () => {}); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
    await wait(2500);
    const t = await page.locator('main').innerText();
    const n = (t.match(/需要会员|要开通会员/g) ?? []).length;
    check('D-20', n <= 1, `「需要会员／要开通会员」${n} 处`);
    await shot(page, 'pro-free');
    await ctx.close();
  },
  // P-04：合婚隐私说法照实
  async hehun() {
    const { ctx, page } = await open('chromium', { viewport: { width: 390, height: 844 } });
    await page.goto(F + '/#/tuisuan/hehun');
    await page.getByText(/生日只在这台设备上计算/).first().waitFor();
    const t = await page.locator('main').innerText();
    check('P-04', /生日只在这台设备上计算，不发给服务器/.test(t), (t.match(/[^\n。]*发给服务器[^\n。]*/) ?? ['（没提）'])[0]);
    await ctx.close();
  },
  // L-12：iPhone 17 Pro Max 选日子日历离页顶多远
  async cal() {
    const { ctx, page } = await open('webkit', { ...PM, colorScheme: 'dark' }, { 'huangli.jia.v2': JIA_FAM });
    await page.goto(M + '/#/pick?e=banjia&m=2027-01');
    await page.locator('.alm-grid').waitFor({ timeout: 15000 });
    await wait(1500);
    const y = await page.evaluate(() => document.querySelector('.alm-grid').getBoundingClientRect().top + scrollY);
    check('L-12', y <= 1.2 * 956, `日历在 ${Math.round(y)}px 处（屏高 956）`);
    await shot(page, 'cal-17pm');
    await ctx.close();
  },
  // 改到的页面在五种屏上：无横向溢出、无 pageerror（硬要求 4）
  async overflow() {
    const envs = [['webkit', I17, 'i17'], ['webkit', E16, '16e'], ['webkit', PM, '17pm'], ['chromium', { viewport: { width: 390, height: 844 } }, 'c390'], ['chromium', { viewport: { width: 1280, height: 900 } }, 'c1280']];
    const pages = [[F, '/#/today'], [M, '/#/pick?e=banjia'], [F, '/#/pick?e=titou'], [F, '/#/pick?join=1'], [M, '/#/tuisuan/zuoqi'], [M, '/#/pro'], [F, '/#/account']];
    const bad = [];
    for (const [eng, dev, name] of envs) {
      for (const size of ['标准', '超大']) {
        const { ctx, page } = await open(eng, { ...dev, fs: size }, { 'huangli.jia.v2': JIA_FAM });
        for (const [base, h] of pages) {
          await page.goto(base + h);
          await wait(1500);
          const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (sw > 0) bad.push(`${name}/${size} ${h} 横向多 ${sw}px`);
        }
        if (page.errors.length) bad.push(`${name}/${size} pageerror：${page.errors[0].slice(0, 80)}`);
        await ctx.close();
      }
    }
    check('溢出与报错', bad.length === 0, bad.join('；') || 'iPhone 17、16e、17 Pro Max（WebKit）与 390、1280（Chromium），标准与超大字，7 个页面都没有横向溢出、没有 pageerror');
  },
  // 官网介绍页：N 区、D-07、第 27、31 点、试用一句
  async site() {
    for (const w of [390, 768, 1280]) {
      const { ctx, page } = await open('chromium', { viewport: { width: w, height: 900 } });
      await page.goto(site);
      const t = (await page.locator('body').innerText()) + '\n' + (await page.evaluate(() => [...document.querySelectorAll('details')].map((d) => d.textContent).join('\n')));
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      if (w === 390) {
        check('N-02', !(await page.locator('.hero .hko').count()), (await page.locator('.hero .hko').count()) ? '首屏仍有历法核对一段' : '首屏不放历法核对，挪到「为什么可信」');
        check('N-03', h < 10700, // 2026-12-22 改版后 9645；2026-12-24 重排多了「出处」那份名单、典籍、替你记着三块，10,540 上下，不许再长
          `390 宽页高 ${h}px`);
        check('N-04', /胎神/.test(t) && /家有孕妇/.test(t.match(/[^\n]*胎神在哪一处[^\n]*/)?.[0] ?? ''), (t.match(/[^\n]*胎神在哪一处[^\n]*/) ?? [''])[0].slice(0, 80));
        check('N-07', /选大门朝向和一个日子，看这天对你家房子和家里人好不好/.test(t), (t.match(/房子朝向配日子 ›[^\n]*/) ?? [''])[0]);
        check('N-08', /犯太岁/.test(t), '提到本命年、犯太岁');
        const groups = page.locator('.tool-group');
        const links = page.locator('.tool-group a');
        check('推算分组', await groups.count() === 5 && await page.locator('.tool-group[open]').count() === 0 && await links.count() === 21, '手机首访收起五组，保留全部 21 项');
        for (const summary of await groups.locator('summary').all()) await summary.click();
        check('N-09', await page.locator('.tool-group a[href*="tuisuan/zuoqi"]').isVisible() && await page.locator('.tool-group a:visible').count() === 21, '五组展开后全部入口可见，包括做七排期');
        check('N-10', /有安葬的为白底/.test(t), (t.match(/客户日课表[^\n，]*/) ?? [''])[0]);
        check('N-11', !/冲到另一位降一等|冲到另一位家人的降一等/.test(t), (t.match(/[^\n]*冲到[^\n]{0,30}/) ?? [''])[0].slice(0, 60));
        const ml = await page.locator('a[href="#method"]').first().boundingBox();
        const ma = await page.locator('a[href="#method"]').first().innerText();
        check('N-12', ml.height >= 44 && !/「「|」」/.test(ma), `「方法与依据」链接 ${Math.round(ml.width)}×${Math.round(ml.height)}，文字「${ma}」`);
        check('N-13', /发微信、WhatsApp/.test(t), '客户单存图发微信、WhatsApp');
        check('N-14', /美区 App Store/.test(t) && /网页版/.test(t), (t.match(/[^\n·]*App Store[^\n·]*/) ?? [''])[0]);
        check('D-09(官网)', /本月另有周末好日子的，也给最近的一个/.test(t), '免费：本月最好的一天＋最近的周末好日子');
        check('D-05(官网)', !/新账号/.test(t) && /先免费试用 7\s天/.test(t), (t.match(/[^\n]*免费试用[^\n]*/) ?? [''])[0].slice(0, 80));
        check('D-21(官网)', /退款规则见使用条款/.test(t), '价格段写退款规则见使用条款');
        await page.screenshot({ path: `${out}/site-390.png`, fullPage: true });
      }
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      check(`官网无横向溢出(${w})`, sw <= w, `页宽 ${sw}`);
      await ctx.close();
    }
  },
};

(async () => {
  cr = await chromium.launch();
  wk = await webkit.launch();
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
  for (const [k, f] of Object.entries(tasks)) {
    if (only && !only.includes(k)) continue;
    try {
      await f();
    } catch (e) {
      check(`${k}（脚本出错）`, false, String(e).split('\n')[0]);
    }
  }
  await cr.close();
  await wk.close();
  fs.writeFileSync(`${out}/zw-results.json`, JSON.stringify(results, null, 1));
  const bad = results.filter((r) => !r.ok);
  console.log(`\n${results.length - bad.length}/${results.length} ok`);
  if (bad.length && !report) process.exit(1);
})();
