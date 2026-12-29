// 今日页首句的「为什么 ›」点开、收起，钮都在手指底下：node e2e/why-stay.cjs <地址>（开发服务器或打包后的都行）
const { webkit, chromium } = require('playwright'); const { STATES } = require('./screens.cjs');
(async () => { let bad = 0; for (const t of [chromium, webkit]) { const b = await t.launch();
  for (const st of STATES.filter((s) => s.name.startsWith('今日'))) for (const [width, height] of [[402, 874], [320, 568]]) for (const sy of [0, 60]) {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block' }), p = await c.newPage();
    await p.clock.install({ time: new Date(`${st.at}:00+08:00`) }); await p.addInitScript((o) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, st.ls);
    await p.goto(`${process.argv[2]}/${st.hash}`);
    const btn = p.locator('.leaf-sum button[aria-expanded]').first(), top = () => btn.evaluate((e) => Math.round(e.getBoundingClientRect().top));
    const run = async () => { for (let i = 0; i < 6; i++) { await p.clock.runFor(500); await p.waitForTimeout(100); } };
    await btn.waitFor({ timeout: 20000 }); await run(); await p.evaluate((y) => scrollTo(0, y), sy); await run();
    const at = [await top()]; for (let i = 0; i < 2; i++) { await btn.click(); await run(); at.push(await top()); }
    const ok = at.every((y) => Math.abs(y - at[0]) <= 2); bad += !ok; if (!ok) console.log(`✗ ${t.name()} ${st.name} ${width} 滚了 ${sy}：${at.join(' → ')}`);
    await c.close();
  } await b.close(); }
console.log(bad ? `${bad} 种挪了` : '点开、收起都没挪'); process.exitCode = bad ? 1 : 0; })();
