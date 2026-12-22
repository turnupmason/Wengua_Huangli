// 官网介绍页 site/huangli/img/ 的截图（2026-12-08，第三轮 N-01、N-02、N-07；第四轮 N-14、N-28、N-31、N-38、N-39、N-45 重拍）：390 宽、2 倍、浅色；简体与繁体（-fan）各一套。
// 时区固定北京时间（不随拍图机器：美国机器拍出「当地1月5日7时10分」「按你所在地的钟点」）。资料一律虚构（「我家」：1985-06-12 生，妻 1987-03-08，大门朝南；出日课：某某堂、某师傅、某某商行）。pro（出日课竖排红单）794 宽、1 倍。
// 用法（在 apps/huangli 下）：
//   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5243
//   node ../../docs/site/site-shots.cjs <输出目录>        # 需 Playwright
//   python -c "import sys,os;from PIL import Image;d=sys.argv[1];[Image.open(os.path.join(d,f)).convert('RGB').save('../../site/huangli/img/'+f[:-4]+'.webp','WEBP',quality=80,method=6) for f in os.listdir(d) if f.endswith('.png')]" <输出目录>
// 选图的讲究：首屏两张（hero、pick）是同一天：2027-01-23，黄道日、搬家上吉（第十一轮 W-7，原来一张 12 月、一张 4 月）；场景卡「今日」用 2026-12-24；页面上的选日例子用 2027-04-17（搬家上吉、出行次吉、开业平）；场景卡不截满是 ✕ 的月历、不截合婚警告、不截「勉强」「平」的日子和交节那一行，
// 截「最好的一天」与候选列表；截取边界落在整条之间（第四轮 N-45）。规则改了、App 结论变了，要重拍并核对 index.html 里的 alt。
const { chromium } = require('playwright');
const B = process.env.HUANGLI_URL || 'http://127.0.0.1:5243';
const OUT = (process.argv[2] || '.') + '/';
// 只重拍几张：ONLY=qiming,pro（逗号分隔，第五轮 N-24 只重拍起名）
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const JIA = { birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子', kids: [{ name: '大宝', birth: '2027-01-07' }] };
(async () => {
  const b = await chromium.launch();
  for (const zt of ['jian', 'fan']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript(([j, z]) => { try { if (!/e=banjia/.test(location.hash)) /* 首屏搬家图不填「我家」：访客自己打开看到的就是这样（第十轮回归 n1） */ localStorage.setItem('huangli.jia.v1', JSON.stringify(j)); localStorage.setItem('huangli.zt', z); } catch {} }, [JIA, zt]);
    // box(p) 回 [上, 下]（页面坐标）
    const shot = async (name, url, box, now = '2026-12-08', fn) => {
      if (ONLY && !ONLY.includes(name)) return;
      const p = await ctx.newPage();
      await p.clock.setFixedTime(new Date(now + 'T06:30:00+08:00')); // 北京早上 6:30：当天好时辰都还没过，样图不出「辰时已过」一类（PR #8 加了已过时段提示）
      await p.goto(B + url); await p.waitForTimeout(3000);
      if (fn) await fn(p);
      await p.waitForTimeout(600);
      const [top, bottom] = await p.evaluate(box);
      // 滚到截取区在视口里（顶栏下面），底栏是 fixed 的，截取区不碰它
      const sy = await p.evaluate((y) => { window.scrollTo(0, y); return window.scrollY; }, top - 80);
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}${name}${zt === 'fan' ? '-fan' : ''}.png`, clip: { x: 0, y: top - sy, width: 390, height: bottom - top } });
      console.log(zt, name, Math.round(bottom - top), await p.evaluate(() => document.documentElement.scrollWidth));
      await p.close();
    };
    // 今日：黄道吉日（2026-12-24 成日），从日期切换那一行起
    await shot('today', '/#/today', () => { const r = document.querySelector('.today-nav').getBoundingClientRect(); return [r.top + scrollY - 12, r.top + scrollY + 588]; }, '2026-12-24');
    // 今日吉凶（D-0022 第 39 点，N-06：场景大卡改今日吉凶、结婚、搬家）：同一天撕页从日子到总评那一句
    await shot('jixiong', '/#/today', () => { const a = document.querySelector('.leaf').getBoundingClientRect(); const b = document.querySelector('.leaf-sum').getBoundingClientRect(); return [a.top + scrollY - 8, b.bottom + scrollY + 14]; }, '2026-12-24');
    // 搬家：本月最好的一天与「为什么不是其他日子」，不含最凶（和首屏「今日」同一天：2027-01-23）
    await shot('pick', '/#/pick?e=banjia&m=2027-01', () => { const a = document.querySelector('.alm-rank').getBoundingClientRect(); const w0 = document.querySelector('.alm-rank-row.is-worst'); const w = (w0.closest('details') ?? w0).getBoundingClientRect(); return [a.top + scrollY - 16, w.top + scrollY - 6]; });
    // 婚嫁：本月最好的一天（不截候选列表，第四轮 N-38；规则 1.28.0 起这对新人 2027-10 只到「平」，改拍 2027-09 的上吉，2026-12-13）
    await shot('hunjia', '/#/pick?e=jiaqu&m=2027-09&b=%E5%B7%B3&g=%E8%BE%B0', () => { const a = document.querySelector('.alm-rank').getBoundingClientRect(); const w0 = document.querySelector('.alm-rank-row.is-worst'); const w = (w0.closest('details') ?? w0).getBoundingClientRect(); return [a.top + scrollY - 16, w.top + scrollY - 6]; });
    // 开业：候选列表前两天（2027 年 5 月：24 日上吉、2 日次吉；4 月首日带交节一行，第四轮 N-31），截到第二条的下边
    await shot('kaiye', '/#/pick?e=kaiye&m=2027-05', () => { const r = document.querySelector('#candidates').getBoundingClientRect(); const li = document.querySelectorAll('#candidates li')[1].getBoundingClientRect(); return [r.top + scrollY - 16, li.bottom + scrollY + 10]; });
    // 起名：林姓女孩配名；繁体界面每个名字下另有粤语拼音与香港证件拼法（第五轮 N-24：旧图拍于粤拼上列表之前）
    await shot('qiming', '/#/tuisuan/qiming', () => { const h = [...document.querySelectorAll('h3,h4')].find((x) => /帮你配名字|幫你配名字/.test(x.textContent)); const r = h.getBoundingClientRect(); return [r.top + scrollY - 16, r.top + scrollY + 424]; }, '2026-12-08', async (p) => {
      await p.fill('input[placeholder="如：张、欧阳"], input[placeholder="如：張、歐陽"]', '林');
      await p.selectOption('select >> nth=0', '女');
      await p.fill('input[type=date]', '2027-01-07');
      await p.click('button[type=submit]'); await p.waitForTimeout(2500);
    });
    // 推算 · 文昌位（2026-12-16 小白通读：推算结果先给一句白话结论和「可以这样用」，官网推算一节改用这张，起名图不再引用）：
    // 学生 2015-03-18 生、考试 2027-06-08（都虚构；这天逢文昌日）；从结论卡截到「可以这样用」，底栏藏起
    await shot('wenchang', '/#/tuisuan/wenchang', () => { const a = document.querySelector('.dj-ans').getBoundingClientRect(); const t = document.querySelector('.dj-todo').getBoundingClientRect(); return [a.top + scrollY - 12, t.bottom + scrollY + 12]; }, '2026-12-08', async (p) => {
      // 开发服务器热更新会整页重载、清掉表单：没出结果就再填一次
      for (let i = 0; i < 5 && !(await p.locator('.dj-ans').count()); i++) {
        const d = p.locator('form.pro-form input[type=date]');
        await d.nth(0).fill('2015-03-18'); await d.nth(1).fill('2027-06-08');
        await p.click('form.pro-form button[type=submit]'); await p.waitForTimeout(2500);
      }
      await p.evaluate(() => document.querySelectorAll('.app-tabs').forEach((e) => (e.style.display = 'none')));
    });
    await ctx.close();
  }
  // 首屏「今日」整屏（第十轮 p31-1）：不填「我家」，从顶栏拍到底栏
  if (!ONLY || ONLY.includes('hero')) for (const zt of ['jian', 'fan']) {
    const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await p.addInitScript((z) => { try { localStorage.setItem('huangli.zt', z); } catch {} }, zt);
    await p.clock.setFixedTime(new Date('2027-01-23T06:30:00+08:00'));
    await p.goto(B + '/#/today'); await p.waitForTimeout(3500);

    await p.screenshot({ path: `${OUT}hero${zt === 'fan' ? '-fan' : ''}.png` });
    await p.close();
  }
  // 人在洛杉矶（第十一轮 W-3）：同一天的时辰盘，从标题截到「时辰按你所在地的钟点排」；机器时区 America/Los_Angeles
  if (!ONLY || ONLY.includes('la')) for (const zt of ['jian', 'fan']) {
    const p = await b.newPage({ viewport: { width: 390, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'America/Los_Angeles' });
    await p.addInitScript((z) => { try { localStorage.setItem('huangli.zt', z); } catch {} }, zt);
    await p.clock.setFixedTime(new Date('2027-01-23T06:30:00-08:00'));
    await p.goto(B + '/#/today'); await p.waitForTimeout(3500);
    await p.evaluate(() => document.querySelectorAll('.app-tabs, .app-top, header').forEach((e) => (e.style.visibility = 'hidden')));
    const [top, bottom] = await p.evaluate(() => { const s = document.querySelector('.today-hours'); s.scrollIntoView(); return [s.getBoundingClientRect().top, s.querySelector('.zl-clock').getBoundingClientRect().bottom + 16]; });
    await p.screenshot({ path: `${OUT}la${zt === 'fan' ? '-fan' : ''}.png`, clip: { x: 0, y: Math.max(0, top), width: 390, height: bottom - top } });
    console.log(zt, 'la', Math.round(bottom - top));
    await p.close();
  }
  // 日课单：开业开店日课竖排红单（第四轮 N-12、N-28、N-39；第六轮回归重拍，D-0023 第 20 点合并后的名字），只放开业开张一件。先在简体里建委托、定稿，再切繁体重开同一张单子
  if (!ONLY || ONLY.includes('pro')) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 1300 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('huangli.zt')) localStorage.setItem('huangli.zt', 'jian'); } catch {} });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-08T10:00:00+08:00'));
    await p.goto(B + '/#/pro'); await p.waitForTimeout(1500);
    const field = (label) => p.locator('.pro-form label', { hasText: label }).locator('input:not([type=checkbox]), select, textarea').first(); // 「家用版」勾选框的说明里也有「馆号」（第五轮重拍）
    const card = (title) => p.locator('.pro-card', { has: p.locator('h3', { hasText: title }) });
    await p.getByRole('button', { name: /新建.?开业开店日课/ }).first().click(); // D-0023 第 20 点：开业、开店合成一个，进去勾
    await p.getByRole('button', { name: '替客户出单', exact: true }).click(); // 新建前先问家用还是替客户出单（2026-12 起）
    await field('馆号').fill('某某堂');
    await field('师傅署名').fill('某师傅');
    await field('客户称呼').fill('某某商行（虚构）');
    await p.check('label:has-text("打印客户称呼") input');
    await field('从哪个月起').fill('2027-05');
    await field('看几个月').selectOption('1');
    // 红单只排一页，两件事以上理由长时会挤出纸外（App 已知限制，2026-12-08 第四轮报给出日课一组），官网示例只放开业一件
    await p.check('.pro-items label:has-text("开业开张") input');
    for (const t of ['开业开张']) {
      const k = card(t);
      await k.locator('.pro-cands li').first().waitFor();
      await k.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
      const h = k.locator('.pro-hours button').first();
      if (await h.waitFor({ timeout: 8000 }).then(() => true, () => false)) await h.click();
    }
    const sure = p.locator('label.pro-sure input'); if (await sure.count()) await sure.check(); // 有先后、冲人提醒时先勾「已核对」
    await p.click('.pro-final');
    await p.click('text=客户日课表');
    await p.waitForSelector('.print-sheet');
    await p.check('label.ps-style input');
    await p.waitForTimeout(800);
    for (const zt of ['jian', 'fan']) {
      if (zt === 'fan') { await p.evaluate(() => localStorage.setItem('huangli.zt', 'fan')); await p.reload(); await p.waitForTimeout(2000); }
      const el = p.locator('.print-sheet');
      await el.screenshot({ path: `${OUT}pro${zt === 'fan' ? '-fan' : ''}.png` });
      console.log(zt, 'pro', await el.evaluate((e) => [e.offsetWidth, e.offsetHeight]));
    }
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
