/**
 * 打开一页、往后翻一天，画面跳不跳（D-0046 第三节）。Chromium 的 layout-shift，资料故意晚 0.7 秒到。
 * node e2e/load-shift.cjs <基址> [页名含]    WHO=member|free：这台设备上次是不是会员（要和基址那边的身份一致）；6 页同时量，JOBS= 改
 * 今日页另量「先滑下去再等」：每个资料请求慢 1.5 秒，一打开就往下滑一屏、两屏，等全部到齐，屏上那一行挪过 1 像素就算没过；Safari 和 Chromium、标准、320、超大字号各量。
 *   ONLY=scroll 只量这个；ONLY=one 不量这个；PAGES=all 连今日以外的页一起量；ALL=1 连脚本也慢（对着打包后的那一版跑）；RAW=1 关掉页面自己的补偿和浏览器的锚定，看原来会挪多少
 * 一页加起来超过 0.1 算没过；翻一天要在 0.2 秒内出全、之后一点不动（开发版慢三四倍，这项对着打包后的那一版量才作数）。
 */
const { chromium, webkit } = require('playwright');
const { STATES } = require('./screens.cjs');
const [,, base, only = ''] = process.argv;
const slow = (ms) => async (r) => { await new Promise((k) => setTimeout(k, ms)); r.continue().catch(() => {}); };
const watch = (o) => {
  for (const [k, v] of Object.entries(o)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
  const say = (x) => { const n = x.node?.nodeType === 1 ? x.node : x.node?.parentElement; return `${n ? `${n.tagName.toLowerCase()}.${String(n.className).split(' ').slice(0, 2).join('.')}` : '?'} ${Math.round(x.previousRect.y)}→${Math.round(x.currentRect.y)} 高${Math.round(x.previousRect.height)}→${Math.round(x.currentRect.height)}`; };
  window.__s = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push({ v: e.value, t: Math.round(e.startTime), n: e.sources.slice(0, 3).map(say) }); }).observe({ type: 'layout-shift', buffered: true });
};
/** 在页面里跑：盯住屏上中间那一行（空着就往上找），记它在画出来的每一帧里挪了多少。 */
const stare = () => {
  const pick = () => { for (let y = innerHeight / 2; y > 0; y -= 14) { const e = document.elementFromPoint(innerWidth / 2, y); if (e?.closest('main') && e.getBoundingClientRect().top > y - 60 /* 点到空白处是整块，不算一行 */) return e; } };
  let el, y; window.__m = []; // 头一回也在画的时候记：半路上量到的是还没画出来的样子
  // 赶在这一帧画出来之前量：新开的 ResizeObserver 排在页面自己那个后面
  const next = () => requestAnimationFrame(() => { const r = new ResizeObserver(() => {
    r.disconnect();
    if (!el?.isConnected) y = (el = pick())?.getBoundingClientRect().top;
    const v = el?.getBoundingClientRect().top;
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 1; // 已经在页底，没得再滚：只记下，不算没过
    if (Math.abs(v - y) > 1) { window.__m.push((end ? '到底' : '') +`${Math.round(v - y)}（${el.textContent.trim().slice(0, 12)}）`); y = v; }
    next();
  }); r.observe(document.body); });
  next();
};
const SIZE = { 标准: { width: 402, height: 760 }, 320: { width: 320, height: 568 }, 超大: { width: 402, height: 760, fs: '超大' } };
const scrolled = async () => {
  let bad = 0;
  const jobs = [webkit, chromium].flatMap((t) => STATES.filter((s) => s.name.includes(only) && (process.env.PAGES === 'all' || s.hash.startsWith('#/today'))).flatMap((st) => Object.keys(SIZE).flatMap((z) => [1, 2].map((n) => ({ t, st, z, n }))))), all = jobs.length;
  const bs = { webkit: await webkit.launch(), chromium: await chromium.launch() };
  await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => { for (let j; (j = jobs.shift());) {
    const { t, st, z, n } = j, { fs, ...viewport } = SIZE[z];
    const ctx = await bs[t.name()].newContext({ viewport, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' }), p = await ctx.newPage(); let busy = 0, last = Date.now();
    await p.clock.install({ time: new Date(`${st.at}:00+08:00`) });
    await p.route(process.env.ALL ? /./ : /\/(api|kb)\//, async (r) => { busy++; await new Promise((k) => setTimeout(k, 1500)); await r.continue().catch(() => {}); busy--; last = Date.now(); });
    await p.addInitScript(([o, raw]) => {
      for (const [k, v] of Object.entries(o)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      if (raw) { window.scrollBy = () => {}; addEventListener('DOMContentLoaded', () => { document.body.style.overflowAnchor = 'none'; }); }
    }, [{ ...st.ls, ...(fs ? { 'huangli.fs': fs } : {}), ...(process.env.WHO ? { 'huangli.ent.last': process.env.WHO } : {}) }, !!process.env.RAW]);
    await p.goto(`${base}/${st.hash}`, { waitUntil: 'commit' });
    await p.waitForFunction((k) => document.documentElement.scrollHeight > innerHeight * (k + 1) || document.querySelector('.leaf-yiji'), n, { timeout: st.hash.startsWith('#/today') ? 60000 : 8000 }).catch(() => {}); // 别的页有的本来就短，等不到就从能滑到的地方看起
    await p.evaluate((k) => scrollTo(0, innerHeight * k), n);
    await p.waitForTimeout(200); // 手停下来以后
    await p.evaluate(stare);
    for (let i = 0; i < 200 && (busy || Date.now() - last < 3000); i++) await p.waitForTimeout(200);
    const m = await p.evaluate(() => window.__m ?? ['页面自己重开了']);
    const no = m.some((x) => !x.startsWith('到底')); if (no) bad++;
    console.log(`${no ? '✗' : '✓'} 滑 ${n} 屏 ${t.name()} ${st.name} ${z}${m.length ? `：挪 ${m.join('、')}` : ''}`);
    await ctx.close();
  } }));
  await bs.webkit.close(); await bs.chromium.close();
  console.log(`先滑再等：${all} 种，${bad ? `${bad} 种挪了` : '一动不动'}`);
  return bad;
};
(async () => {
  if (process.env.ONLY === 'scroll') process.exit(await scrolled() ? 1 : 0);
  const b = await chromium.launch(); let bad = 0;
  const open = async (st, ms) => {
    const ctx = await b.newContext({ viewport: { width: 402, height: 760 }, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' }), p = await ctx.newPage();
    await p.clock.install({ time: new Date(`${st.at}:00+08:00`) });
    await p.route(/\/api\//, slow(ms));
    await p.addInitScript(watch, { ...st.ls, ...(process.env.WHO ? { 'huangli.ent.last': process.env.WHO } : {}) });
    await p.goto(`${base}/${st.hash}`, { timeout: 60000 });
    return { p, ctx };
  };
  const one = async (st) => {
    const { p, ctx } = await open(st, 700);
    await p.waitForTimeout(1800); // 头两秒按真实时间走，别把短的等待催过去
    for (let i = 0; i < 30; i++) { await p.clock.runFor(200); await p.waitForTimeout(120); }
    const s = await p.evaluate(() => window.__s), sum = s.reduce((a, x) => a + x.v, 0);
    if (sum > 0.1) bad++;
    console.log([`${sum > 0.1 ? '✗' : sum > 0.02 ? '·' : '✓'} ${st.name} ${sum.toFixed(3)}`, ...(sum > 0.02 ? s.filter((y) => y.v > 0.01).slice(0, 4).map((x) => `     ${x.v.toFixed(3)} @${x.t} ${x.n.join(' | ')}`) : [])].join('\n'));
    await ctx.close();
  };
  const left = STATES.filter((s) => s.name.includes(only)), all = left.length;
  await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 6) }, async () => { for (let st; (st = left.shift());) await one(st); }));
  // 翻页比的是毫秒，等上面都量完再单独量
  const born = STATES.find((s) => s.name === '今日-填了生日');
  if (born.name.includes(only)) {
    const { p, ctx } = await open(born, 400);
    await p.waitForTimeout(8000);
    for (let k = 1; k <= 4; k++) {
      const r = await p.evaluate(async () => {
        const t0 = performance.now(), d0 = document.querySelector('.leaf-day').textContent; let full = 0;
        document.querySelector('[aria-label*="后一天"]').click();
        setTimeout(() => { window.__s = []; }, 200);
        while (performance.now() - t0 < 2000) { await new Promise((f) => requestAnimationFrame(f)); const q = (x) => document.querySelector(x)?.textContent ?? '正在'; if (!full && q('.leaf-day') !== d0 && !/正在/.test(q('.leaf-sum') + q('.leaf-yiji'))) full = Math.round(performance.now() - t0); }
        return { full, moved: window.__s.reduce((a, x) => a + x.v, 0) };
      });
      const ok = r.full && r.full < 200 && r.moved < 0.005; if (!ok) bad++;
      console.log(`${ok ? '✓' : '✗'} 往后翻第 ${k} 天：${r.full || '没'} 毫秒出全，之后挪动 ${r.moved.toFixed(3)}`);
      await p.waitForTimeout(1500);
    }
    await ctx.close();
  }
  console.log(`量了 ${all} 页，${bad ? `${bad} 处没过` : '全过'}`);
  await b.close(); bad += process.env.ONLY === 'one' ? 0 : await scrolled(); process.exit(bad ? 1 : 0);
})();
