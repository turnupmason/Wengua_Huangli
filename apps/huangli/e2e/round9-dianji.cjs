/**
 * 第六轮 J 区、Q 区界面回归（我家组分支一）：WebKit iPhone 16e / 17 / 17 Pro Max 与 Chromium 390 / 1280 各走一遍。
 * 用法：node e2e/round9-dianji.cjs http://127.0.0.1:5443   （会员开发服务器；需 Playwright）
 * 查：J-03 多词 0 处的建议说「分开搜」、建议之间有顿号；J-05 典籍首页高度；J-06 点进典籍不先停在「正在打开典籍…」；
 * J-08 页顶时「目录」浮钮不压正文；Q-01 搜「约会」给今日出口；全程无横向溢出、无 pageerror。
 */
const { webkit, chromium, devices } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5443';
const fail = [];
const ok = (c, m) => (c ? console.log('  ✓', m) : (fail.push(m), console.log('  ✗', m)));

async function run(label, engine, opts) {
  console.log(label);
  const browser = await engine.launch();
  const page = await (await browser.newContext(opts)).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const over = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

  await page.goto(`${base}/#/dianji/search?q=${encodeURIComponent('入宅 先后')}`);
  await page.waitForSelector('#dj-total', { timeout: 30000 });
  const t = await page.evaluate(() => document.body.innerText);
  ok(/没查到同时含这些词的行，分开搜各有结果/.test(t) && /先后\s*、\s*入宅|入宅\s*、\s*先后/.test(t), 'J-03 建议说分开搜、两个词之间有顿号');
  ok(!(await over()), 'J-03 无横向溢出');
  for (const term of ['入宅', '先后']) {
    const href = await page.getByRole('link', { name: '改搜「' + term + '」' }).getAttribute('href', { timeout: 5000 });
    ok(new URLSearchParams(href.split('?')[1]).get('q') === term, 'J-03 改搜链接指向' + term);
  }

  await page.goto(`${base}/#/dianji`);
  await page.waitForSelector('.dj-books', { timeout: 15000 });
  await page.waitForTimeout(800);
  const h = await page.evaluate(() => Math.max(...[...document.querySelectorAll('*')].map((e) => e.scrollHeight)));
  ok(h < 4000, `J-05 典籍首页高 ${h}px（改前约 5243px）`);

  await page.goto(`${base}/#/today`);
  await page.waitForTimeout(4000);
  await page.evaluate(() => (location.hash = '#/dianji'));
  await page.waitForTimeout(120);
  const opening = await page.evaluate(() => document.body.innerText.includes('正在打开典籍'));
  ok(!opening, 'J-06 点进典籍不再停在「正在打开典籍…」');

  await page.goto(`${base}/#/dianji/book?b=B007`);
  await page.waitForTimeout(3000);
  const cover = await page.evaluate(() => {
    const f = document.querySelector('.dj-fab');
    if (!f || getComputedStyle(f).opacity === '0') return '';
    const b = f.getBoundingClientRect();
    const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) {
      if (!n.textContent.trim() || f.contains(n)) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const c of r.getClientRects()) if (c.right > b.left && c.left < b.right && c.bottom > b.top && c.top < b.bottom) return n.textContent.trim().slice(0, 20);
    }
    return '';
  });
  ok(!cover, `J-08 页顶浮钮不压字${cover ? `（压住：${cover}）` : ''}`);

  await page.goto(`${base}/#/pick`);
  await page.waitForSelector('.alm-search input');
  await page.fill('.alm-search input', '约会');
  // 搜索词典独立加载，等到真实结果出现再核对两个出口。
  const f = await page.locator('.alm-found').innerText({ timeout: 10000 });
  ok(/今天宜不宜出门见人/.test(f) && /出行远行/.test(f), 'Q-01 搜「约会」给今日与出行两个出口');
  ok(!(await over()), 'Q-01 无横向溢出');
  ok(!errs.length, `无 pageerror${errs.length ? `：${errs.join(' | ')}` : ''}`);
  await browser.close();
}

(async () => {
  await run('WebKit iPhone 16e', webkit, { ...devices['iPhone 16e'] });
  await run('WebKit iPhone 17', webkit, { ...devices['iPhone 17'] });
  await run('WebKit iPhone 17 Pro Max', webkit, { ...devices['iPhone 17 Pro Max'] });
  await run('Chromium 390', chromium, { viewport: { width: 390, height: 844 } });
  await run('Chromium 1280', chromium, { viewport: { width: 1280, height: 900 } });
  if (fail.length) {
    console.log(`\n${fail.length} 项不过`);
    process.exit(1);
  }
  console.log('\n全部通过');
})();
