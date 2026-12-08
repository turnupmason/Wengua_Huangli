/**
 * 端到端冒烟（Playwright，环境里预装；不在 package.json 依赖中）。先起开发服务器：
 *   HUANGLI_DEV_ENTITLEMENT=member HUANGLI_DEV_DELAY_MS=800 npx vite --host 127.0.0.1 --port 5180
 * 再跑：node e2e/flow.cjs [http://127.0.0.1:5180] [截图目录]
 * 走「独立启动 → 今日黄历 → 搬家入宅 → 本月候选 → 点候选看依据 → 跨月／跨年后选中日一致」，并截手机与桌面图。
 * 断言写死 2026-12 的数据（规则集 1.18.0、2026-12-07 实测；候选按好坏排序）。改判定、升规则集后要按新数据更新这里。
 */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const shots = process.argv[3] || '.';
const assert = (c, m) => { if (!c) { throw new Error('FAIL: ' + m); } console.log('ok -', m); };

async function selectedState(page) {
  return page.evaluate(() => {
    const sel = document.querySelector('.alm-cell.is-sel');
    const on = document.querySelector('.alm-list button.on');
    const leafDay = document.querySelector('.alm-side .leaf-day')?.textContent;
    const top = document.querySelector('.alm-side .leaf-top span')?.textContent;
    return { cell: sel?.getAttribute('aria-label') ?? null, list: on?.querySelector('.d b')?.textContent ?? null, leafDay, top, hash: location.hash, verdict: document.querySelector('.alm-verdict-head')?.textContent ?? null, empty: !!document.querySelector('.alm-empty-detail') };
  });
}

(async () => {
  const browser = await chromium.launch();
  for (const [name, ctxOpts] of [['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['desktop', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }]]) {
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    // 断言写死 2026-12 的候选：把「今天」定在 2026-11-30，已过去的日子不当候选（第二轮试用）不影响这些断言
    await page.clock.setFixedTime(new Date('2026-11-30T10:00:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + '/#/today?d=2026-12-06');
    await page.waitForSelector('.leaf-gz');
    assert((await page.textContent('.leaf-week')).includes('农历十月廿八'), `${name}: 今日黄历 2026-12-06 显示农历十月廿八`);
    assert((await page.textContent('.leaf-gz')).includes('甲寅日'), `${name}: 干支 甲寅日`);
    // 今日页第二批：「最好」只列白天 7–21 点，有「分享这一天」，「为什么」每个时辰一句话
    await page.waitForSelector('.today-share');
    const bestRow = await page.$$eval('.zl-sum > div', (ds) => ds.map((d) => d.textContent).find((t) => t.startsWith('最好')) ?? '');
    assert(!/[子丑寅卯亥]/.test(bestRow.slice(2)), `${name}: 「最好」只列白天时辰 (${bestRow})`);
    assert((await page.$$('.zl-hours .zl-say')).length === 12, `${name}: 「为什么」12 个时辰各一句`);
    await page.screenshot({ path: `${shots}/${name}-today.png`, fullPage: name === 'desktop' });
    await page.goto(base + '/#/pick?e=banjia&m=2026-12');
    await page.reload();
    // 「我家」必填（创始人 2026-12-07）：没填时卡片展开、日历不标候选；填好（虚构：1985-06-12 生、大门朝西）后才出候选
    await page.waitForSelector('.alm-jia.is-need[open]');
    assert((await page.textContent('.alm-calnote')).includes('填好上面的「我家」'), `${name}: 没填「我家」时先要求填`);
    await page.fill('.alm-jia-body input[type=date]', '1985-06-12');
    await page.click('.alm-jia-eight >> text="西"'); // 大门朝西＝卯山
    assert(!(await page.$('.alm-list li')), `${name}: 没点「保存」前不重算`);
    await page.click('.alm-jia-ok');
    await page.waitForSelector('.alm-toast');
    assert((await page.textContent('.alm-toast')).includes('已按你家重新算好'), `${name}: 保存后浮出「已算好」提示`);
    await page.waitForSelector('.alm-state', { timeout: 3000 }).then(() => console.log('ok -', name, ': 查询中提示出现（会员确认前不弹开通页）')).catch(() => console.log('note -', name, ': 查询中提示未捕捉到（太快）'));
    await page.waitForSelector('.alm-list li');
    // 底部条只在日历和候选列表都滚出屏幕时出现（第二轮试用：别压住日历）
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    if (name === 'desktop') {
      // 桌面左栏日历跟着屏幕走（第二轮试用 n4），日历一直在屏幕上，不出底部条
      await page.evaluate(() => window.scrollTo(0, 1500));
      await page.waitForTimeout(300);
      const top = await page.$eval('.alm-cal', (e) => e.getBoundingClientRect().top);
      assert(top >= 0 && top < 120 && !(await page.$('.alm-bar')), `${name}: 往下滚到右栏详情时日历仍在屏幕上（top ${Math.round(top)}），不出底部条`);
    }
    const barSel = name === 'desktop' ? '.alm-calnote' : '.alm-bar';
    await page.waitForSelector(barSel);
    const bar = await page.textContent(barSel);
    const bm = /宜搬家入宅(?:：|的好日子 )(\d+)\s*天(?:（另 (\d+) 天可考虑）|，另有 (\d+) 天可以考虑)?/.exec(bar);
    assert(bm && Number(bm[1]) + Number(bm[2] ?? bm[3] ?? 0) === 5, `${name}: 候选天数：好日子加可考虑共 5 天 (${bar.trim()})`);
    const days = await page.$$eval('.alm-list .d b', (els) => els.map((e) => e.textContent));
    assert(days.join(',') === '24,12,1,17,8', `${name}: 按你家排好坏 24、12、1、17、8 日 (${days.join(',')})`);
    let s = await selectedState(page);
    assert(s.leafDay === "24" && s.list === "24" && s.hash.includes("d=2026-12-24"), `${name}: 填好「我家」后自动选中第一个候选 24 日（月历、列表、详情、地址一致） ${JSON.stringify(s)}`);
    assert(s.verdict && s.verdict.includes('次吉'), `${name}: 详情先说「这一天对搬家入宅：次吉」`);
    if (name !== 'desktop') await page.click('.alm-bar button');
    await page.click('.alm-list li:nth-child(3) button');
    await page.waitForFunction(() => document.querySelector('.alm-side .leaf-day')?.textContent === '1');
    s = await selectedState(page);
    assert(s.list === '1' && s.cell.startsWith('2026-12-01'), `${name}: 点第三个候选 1 日，月历与详情同步`);
    await page.click('.alm-more summary');
    await page.waitForSelector('.alm-rows dt');
    assert((await page.$$eval('.alm-rows dt', (e) => e.map((x) => x.textContent))).includes('建除'), `${name}: 展开后看到建除等细节`);
    if (name === 'mobile') await page.screenshot({ path: `${shots}/${name}-pick-detail.png` });
    // 跨月（跨年）：12 月 → 次年 1 月
    await page.click('button[aria-label="下个月"]');
    await page.waitForFunction(() => location.hash.includes('m=2027-01'));
    await page.waitForFunction(() => document.querySelector('.alm-list h3')?.textContent.includes('2027年1月') && document.querySelector('.alm-side .leaf-top span')?.textContent.includes('2027年1月'));
    await page.waitForTimeout(300);
    s = await selectedState(page);
    const janFirst = await page.$$eval('.alm-list .d b', (els) => els.map((e) => e.textContent)[0]);
    assert(s.top && s.top.includes('2027年1月') && s.leafDay === janFirst && s.list === janFirst && s.hash.includes(`d=2027-01-${String(janFirst).padStart(2, '0')}`), `${name}: 跨年到 2027-01 后详情跟着到新月第一个候选 ${janFirst} 日（旧版会停在 12 月 1 日）`);
    // 回到 12 月
    await page.click('button[aria-label="上个月"]');
    await page.waitForFunction(() => location.hash.includes('m=2026-12'));
    await page.waitForFunction(() => document.querySelector('.alm-side .leaf-day')?.textContent === '24');
    s = await selectedState(page);
    assert(s.list === '24', `${name}: 切回 12 月选中 24 日`);
    if (name === 'desktop') await page.screenshot({ path: `${shots}/${name}-pick.png`, fullPage: true });
    if (name === 'mobile') {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${shots}/${name}-pick-top.png` });
    }
    // 婚嫁：换生肖更新候选与分享
    await page.goto(base + '/#/pick?e=jiaqu&m=2027-03');
    await page.reload();
    await page.waitForSelector('select[aria-label="女方生肖"]');
    await page.selectOption('select[aria-label="女方生肖"]', '子');
    await page.selectOption('select[aria-label="男方生肖"]', '寅');
    await page.waitForFunction(() => /本月/.test(document.querySelector('.alm-calnote')?.textContent ?? ''));
    const a = await page.textContent('.alm-calnote');
    await page.selectOption('select[aria-label="女方生肖"]', '卯');
    await page.waitForFunction((prev) => document.querySelector('.alm-calnote')?.textContent !== prev || location.hash.includes('b=%E5%8D%AF'), a);
    await page.waitForTimeout(500);
    const b = await page.textContent('.alm-calnote');
    console.log('ok -', name, ': 婚嫁 2027-03 子/寅:', a.trim(), ' → 卯/寅:', b.trim());
    assert(errors.length === 0, `${name}: 页面无脚本错误 ${errors.join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
