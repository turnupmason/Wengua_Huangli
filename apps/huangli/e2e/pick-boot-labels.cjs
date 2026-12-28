// 暂缓主程序，逐日对照与正式月历共用的公开日期格。node e2e/pick-boot-labels.cjs http://127.0.0.1:53703/huangli/app/
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost', 'wengualabs.com'].includes(base.hostname)) throw Error('仅限黄历');
async function check(browser, width, fan, broken) {
  const p = await browser.newPage({ locale: fan ? 'zh-TW' : 'zh-CN', colorScheme: fan ? 'dark' : 'light',
    viewport: { width, height: 740 }, serviceWorkers: 'block' });
  const issues = [], requests = [];
  p.on('pageerror', e => issues.push(e.message));
  let release;
  const held = new Promise(done => { release = done; });
  try {
    await p.route(/\/index-[\w-]+\.js$/, async route => { await held; await route.continue().catch(() => {}); });
    const response = await p.request.get(base.href);
    const html = await response.text();
    const months = JSON.parse(html.match(/window.__huangliInitialMonths = (\{[^;]+\});/)[1]);
    const [a,b] = Object.keys(months).sort();
    const first = a + '-01', conflict = b + '-02';
    await p.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
    if (broken) await p.route(base.href, route => route.fulfill({ contentType: 'text/html; charset=utf-8',
      body: html.replace(JSON.stringify(months), JSON.stringify({ ...months, [a]: { ...months[a], rules: 'old' },
        [b]: { ...months[b], cells: months[b].cells.slice(1) } })) }));
    p.on('request', r => { if (/\/assets\/month-|\/api\/almanac\/month/.test(r.url())) requests.push(r.url()); });
    await p.goto(base.href + '#/pick?m=' + a + '&d=' + conflict, {waitUntil:'commit'});
    const grid = p.locator('.boot-month');
    await grid.waitFor();
    assert.equal(await p.locator('.boot-head').innerText(),fan ? '問卦•黃曆' : '问卦•黄历');
    assert.equal(await p.locator('#boot-date').inputValue(), '');
    assert.equal(await grid.locator('[aria-pressed=true]').count(), 0);
    const names = await p.evaluate(() => window.__huangliBootNames);
    for (const month of [a,b]) {
      if (month === b) await grid.locator('.boot-next').press('Enter');
      const cells = months[month].cells.map(([date, sub, kind]) => ({ date, sub, kind })).filter(c => c.date.startsWith(month));
      const actual = await grid.locator('[data-day]').evaluateAll(all => all.map(el => [el.dataset.day, el.querySelector('small')?.textContent || '', el.getAttribute('aria-label'), el.clientWidth, el.scrollWidth, el.clientHeight]));
      assert.equal(actual.length, cells.length);
      cells.forEach(({date,sub,kind},i) => {
        const [day,label,spoken,width,scroll,height] = actual[i];
        assert.equal(day,date);
        const lunar = (fan && names[sub]) || sub, first = kind === 'month'; // 每月初一：格子写「初一」，读屏连月份一起读
        assert.equal(label, broken ? '' : first ? '初一' : lunar);
        assert(spoken.endsWith(broken ? '' : first ? lunar + '初一' : lunar));
        assert(width >= 28 && height >= 44 && scroll <= width + 1);
      });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth),width);
      if (!broken && process.env.HUANGLI_QA_SHOTS && browser.browserType().name() === 'chromium')
        await p.screenshot({path:process.env.HUANGLI_QA_SHOTS + '/initial-' + width + '-' + month + '.png',fullPage:true});
    }
    assert.deepEqual(requests,[]);
    await grid.locator('.boot-prev').press('Enter');
    await grid.locator('[data-day="' + first + '"]').press('Enter');
    release();
    await p.locator('.alm-cell[aria-pressed=true][data-date="' + first + '"]').waitFor();
    assert.deepEqual(issues,[]);
    console.log(browser.browserType().name(), width, fan ? '繁体' : '简体', broken ? '旧版及缺项，退回公历' : '逐日核对月历副标题', '月份冲突、键盘、选日接管通过');
  } finally { release(); await p.close(); }
}
(async () => {
  for (const engine of [chromium,webkit]) {
    const b = await engine.launch();
    try {
      await check(b,280,true,false);
      await check(b,375,false,false);
      await check(b,1280,false,true);
    } finally { await b.close(); }
  }
})().catch(e => {console.error(e);process.exitCode=1});
