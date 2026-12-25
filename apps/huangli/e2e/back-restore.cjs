// 返回以后回到原来翻到的位置，原来点开的折叠还开着（D-0047 第 75 条）。选日子、今日各走一遍：点开两处折叠 → 往下翻 → 进典籍 → 返回。每页两遍：停一会再走；一停手马上点底栏走（2026-12-25）。
// 用法：node e2e/back-restore.cjs <会员版地址> [宽]　有不合的退出码 1。钟是假的（screens.cjs），等用 tick。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, W = '402'] = process.argv;
const tick = async (page, ms) => { for (let i = 0; i < ms / 100; i++) { await page.clock.runFor(100); await page.waitForTimeout(60); } }; // 假钟每走 100 毫秒真等 60 毫秒：取资料是真的，走太快会在资料到之前就放弃恢复
(async () => { const b = await webkit.launch(); let bad = 0;
  for (const fast of [false, true]) for (const name of ['选日子-搬家', '选日子-婚嫁', '今日-填了生日']) { const st = STATES.find((s) => s.name === name); const { page, ctx } = await open(b, BASE, st, { width: +W }); await tick(page, 2500);
    const keys = await page.evaluate(() => { const key = (d) => (d.querySelector('summary')?.textContent ?? '').replace(/\s+/g, '').slice(0, 24); const ds = [...document.querySelectorAll('main details:not([open])')].filter((d) => d.checkVisibility() && d.querySelector('summary')?.checkVisibility() && key(d)).slice(-2); for (const d of ds) d.querySelector('summary').click(); return ds.map(key); });
    await tick(page, 800);
    const y0 = await page.evaluate(() => { const y = Math.max(200, document.documentElement.scrollHeight - innerHeight - 120); window.scrollTo(0, y); return Math.round(scrollY); }); await page.waitForTimeout(60); /* 滚动事件先到 */ if (!fast) await tick(page, 800);
    const url0 = page.url();
    await page.evaluate(() => { [...document.querySelectorAll('.app-tabbar a, .app-tabbar button')].find((x) => /典籍/.test(x.textContent)).click(); }); await tick(page, 1500);
    await page.evaluate(() => history.back()); await tick(page, 4500);
    const got = await page.evaluate((keys) => ({ y: Math.round(scrollY), open: keys.map((k) => [...document.querySelectorAll('main details[open]')].some((d) => (d.querySelector('summary')?.textContent ?? '').replace(/\s+/g, '').slice(0, 24) === k)) }), keys);
    const ok = page.url() === url0 && Math.abs(got.y - y0) <= 8 && keys.length > 0 && got.open.every(Boolean);
    console.log(`${ok ? '✓' : '✗'} ${name}${fast ? '（马上走）' : ''}：位置 ${y0} → ${got.y}；折叠 ${keys.map((k, i) => `「${k}」${got.open[i] ? '开着' : '收起了'}`).join('、')}${page.url() === url0 ? '' : '；地址变了 ' + page.url().split('#')[1]}`);
    if (!ok) bad++; await ctx.close(); }
  await b.close(); process.exit(bad ? 1 : 0); })();
