// 弹层开关前后：滚动位置一字不差、页面没重建、地址是新的。罗盘（首页方位行、今日方位、量大门）、账号页、分享预览 × 横竖深浅 × 各种关法。
// 弹层开着时底下那页自己改了地址的（数据到了补上选中的那天）也走；罗盘那一包下得慢、下不到、转屏后马上点，都要有反应。
// 用法：node e2e/layer-back.cjs <会员版地址> [横|横深|竖|竖深|全] [首页方位行|今日方位|量大门|账号页|分享预览]　有不合的退出码 1。手指点坐标，不让 Playwright 自己挪页面。
const { webkit } = require('playwright');
const [,, BASE, ONLY, WHAT] = process.argv;
const JIA = JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子', head: '丈夫' }] }); // 虚构
let bad = 0, n = 0;
const say = (ok, ...a) => { n++; if (!ok) bad++; console.log(ok ? '✓' : '✗', ...a); };
const open = async (b, { width = 402, height = 874, dark } = {}) => {
  const ctx = await b.newContext({ viewport: { width, height }, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.addInitScript((jia) => {
    try { localStorage.setItem('huangli.jia.v2', jia); } catch { /* 无痕 */ }
    window.DeviceOrientationEvent ??= class extends Event {}; // 桌面版 webkit 没有这个事件，手指也不算粗：垫上
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/pointer: coarse/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q));
    setInterval(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: 112, webkitCompassAccuracy: 10 })), 50);
  }, JIA);
  return { p, ctx };
};
const door = async (p) => {
  await p.goto(BASE + '/#/pick?e=banjia'); await p.locator('.alm-jia').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(1200);
  if (!(await p.locator('.alm-jia-eight').count())) await p.locator('.alm-jia summary').first().click();
  return p.getByRole('button', { name: /用手机量大门朝向/ }).first();
};
const places = async (p, name) => { await p.goto(BASE + '/#/today?to=fang'); return p.getByRole('button', { name }).first(); };
const center = async (p, go) => { await go.waitFor({ timeout: 40000 }); await p.waitForFunction(() => !/正在看今天/.test(document.querySelector('.leaf-sum')?.textContent ?? ''), null, { timeout: 40000 }); /* 首页那句总结还没到时会长一行，和弹层无关 */ await go.evaluate((e) => { if (!e.closest('.app-head')) e.scrollIntoView({ block: 'center' }); }); };
const tap = async (p, go) => { const r = await go.boundingBox(); await p.touchscreen.tap(r.x + Math.min(20, r.width / 2), r.y + r.height / 2); };
const SHUT = { 叉: (p, box) => p.locator(`${box} .acct-x`).tap(), 外面: (p) => p.touchscreen.tap(6, 6), Esc: (p) => p.keyboard.press('Escape'), 返回: (p) => p.goBack(), 选定: (p) => p.locator('.luo-go').tap() };
// 眼前的东西动没动：钮在屏上的位置。上面的内容晚到、长高了，浏览器会把滚动位置加上同样多，屏上不动，这不算跳；长了多少照样写出来
const Y = (go) => go.evaluate((e) => ({ y: Math.round(scrollY), top: Math.round(e.getBoundingClientRect().top) }));
(async () => {
  const b = await webkit.launch();
  const WIDE = { width: 874, height: 402 };
  for (const [size, o] of [['横', WIDE], ['横深', { ...WIDE, dark: true }], ['竖', {}], ['竖深', { dark: true }]].filter(([k]) => !ONLY || ONLY === '全' || k === ONLY)) {
    const { p, ctx } = await open(b, o);
    for (const [what, box, go0, hows] of [
      ['首页方位行', '.luo', async () => { await p.goto(BASE + '/#/today'); return p.locator('.leaf-fang').first(); }, ['叉', '外面', 'Esc', '返回']],
      ['今日方位', '.luo', () => places(p, /打开罗盘找方向/), ['叉', '外面', 'Esc', '返回']],
      ['量大门', '.luo', () => door(p), ['叉', '外面', 'Esc', '返回', '选定']],
      ['账号页', '.acct', () => places(p, '分享图片'), ['叉', 'Esc', '返回']],
      ['分享预览', '.share-preview', () => places(p, '分享图片'), ['Esc', '返回']],
    ].filter(([k]) => !WHAT || k === WHAT)) try {
      const go = await go0(); await center(p, go); await p.waitForTimeout(1200);
      for (const moved of [false, true]) for (const how of hows) {
        await center(p, go); await p.waitForTimeout(400); await go.evaluate((e) => { e.__same = 1; });
        const y0 = await Y(go); if (what === '账号页') await p.evaluate(() => window.dispatchEvent(new CustomEvent('huangli:open-account', { detail: 'account' }))); /* 登录、开通各处都发这一个 */ else await tap(p, go); await p.locator(box).waitFor({ timeout: 20000 }); await p.waitForTimeout(500);
        const y1 = await Y(go);
        const want = await p.evaluate((moved) => { if (moved) history.replaceState(history.state, '', location.hash.split('&t=')[0] + (location.hash.includes('?') ? '' : '?') + '&t=' + Math.round(performance.now())); return location.href; }, moved);
        await SHUT[how](p, box); await p.locator(box).waitFor({ state: 'detached', timeout: 8000 }); await p.waitForTimeout(900);
        const y2 = await Y(go), alive = await go.evaluate((e) => !!e.__same), url = p.url() === want;
        const grew = y2.y - y0.y;
        say(y0.top === y1.top && y1.top === y2.top && alive && url, `${size} ${what} ${how}${moved ? '，开着时改了地址' : ''}：${y0.y} → ${y1.y} → ${y2.y}，屏上 ${y0.top} → ${y1.top} → ${y2.top}${grew ? `（上面晚到的长高 ${grew}）` : ''}${alive ? '' : '，页面重建了'}${url ? '' : '，地址退回旧的'}`);
      }
      if (what === '首页方位行') { // 罗盘底下「看方位怎么来的」：关掉、停在那一行、打开着；再返回不冒出罗盘
        await center(p, go); await tap(p, go); await p.locator('.luo-from').tap(); await p.locator(box).waitFor({ state: 'detached', timeout: 8000 }); await p.waitForTimeout(1500);
        const r = await p.evaluate(() => { const e = document.getElementById('lore-fang'), t = e.getBoundingClientRect().top; return { open: e.open, t: Math.round(t), ok: e.open && t >= 0 && t < innerHeight / 2 && e.contains(document.activeElement) }; });
        say(r.ok, `${size} 看方位怎么来的：${JSON.stringify(r)}`);
      }
    } catch (e) { say(false, size, what, e.message.split('\n')[0]); }
    await ctx.close();
  }
  // 点了要有反应
  if (!ONLY) for (const [name, o, before, act] of [
    ['那一包慢 3 秒', WIDE, (p) => p.route(/\/Compass[.-][^/]*(tsx|js|css)/, async (r) => { await new Promise((k) => setTimeout(k, 3000)); await r.continue().catch(() => {}); }), async (p) => { await p.waitForTimeout(600); const s = await p.locator('.acct').textContent(); await p.locator('.luo').waitFor({ timeout: 15000 }); return /正在打开罗盘/.test(s); }],
    ['那一包下不到', WIDE, (p) => p.route(/\/Compass[.-][^/]*(tsx|js|css)/, (r) => r.abort()), async (p) => { await p.waitForTimeout(1200); return /重试/.test(await p.locator('.acct').textContent()); }],
    ['转屏后马上点', {}, null, async (p) => p.locator('.luo').waitFor({ timeout: 5000 }).then(() => true)],
  ]) {
    const { p, ctx } = await open(b, o);
    try { if (before) await before(p); const go = await door(p); await center(p, go); await p.waitForTimeout(400); if (!before) { await p.setViewportSize(WIDE); await center(p, go); } await tap(p, go); say(await act(p), name); } catch (e) { say(false, name, e.message.split('\n')[0]); }
    await ctx.close();
  }
  await b.close(); console.log(bad ? `不合 ${bad}／${n}` : `${n} 次全合`); process.exit(bad ? 1 : 0);
})();
