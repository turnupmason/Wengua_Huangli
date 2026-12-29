// 介绍页整页分段截图（改前改后对着看）：每种宽 × 浅色、深色，从上到下切成一段一段。本机用 WebKit，只算预筛；真机样子以 iOS 模拟器为准。
// 用法（先照 intro-serve.cjs 开好预览）：node docs/site/intro-shots.cjs <输出目录>
//   环境变量：URL=http://127.0.0.1:6431/huangli/  W=375,402,768,1280  SCHEME=light,dark  SEG=每段多高  DPR=2  OPEN=1 把折叠都展开  FAN=1 繁体
//   大字两种，都让窄屏样式真的触发：ZOOM=1.5 是 Safari「页面缩放」150%（视口真的变窄成 W÷1.5，图仍是 W 那么宽）；TEXT=1.3 是只放大字（微信里调字号、安卓系统字号），视口不变、每个字乘 1.3
const { webkit } = require('playwright');
const OUT = (process.argv[2] || '.') + '/', URL_ = process.env.URL || 'http://127.0.0.1:6431/huangli/';
const WS = (process.env.W || '375,402,768,1280').split(',').map(Number), SCHEMES = (process.env.SCHEME || 'light,dark').split(',');
const SEG = Number(process.env.SEG || 1400), DPR = Number(process.env.DPR || 1), ZOOM = Number(process.env.ZOOM || 1), TEXT = Number(process.env.TEXT || 0);
(async () => {
  require('node:fs').mkdirSync(OUT, { recursive: true });
  const b = await webkit.launch();
  for (const w0 of WS) for (const scheme of SCHEMES) {
    const w = Math.round(w0 / ZOOM);
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: DPR * ZOOM, colorScheme: scheme, locale: process.env.FAN ? 'zh-TW' : 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+08:00')); // 首屏「你要办什么事」的答案跟着日子走，定住才好比
    await p.goto(URL_, { waitUntil: 'networkidle' });
    // 本机的 WebKit 认 text-wrap-style: pretty，真 Safari 走的是 auto（页面里用 @supports 关了）：这里照 Safari 的来
    await p.addStyleTag({ content: 'p, li, dd, summary { text-wrap-style: auto; }' }); // 不带 !important：问答标题、宽屏导语的 balance 更具体，照旧生效，和真 Safari 一样
    // 只放大字：先都量好再一起写回，不然父子连乘
    if (TEXT) await p.evaluate((k) => { const all = [...document.querySelectorAll('body, body *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); for (const [e, px] of all) e.style.fontSize = px * k + 'px'; }, TEXT);
    if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
    // 懒加载的图先都取来
    const h = await p.evaluate(async () => {
      await Promise.all([...document.images].map((im) => { im.loading = 'eager'; return im.complete && im.naturalWidth ? im.decode().catch(() => {}) : new Promise((r) => { im.onload = im.onerror = r; }); }));
      await new Promise((r) => setTimeout(r, 300)); return document.documentElement.scrollHeight;
    });
    const tag = `${w0}-${scheme}${ZOOM > 1 ? '-zoom' + Math.round(ZOOM * 100) : ''}${TEXT ? '-text' + Math.round(TEXT * 100) : ''}${process.env.OPEN ? '-open' : ''}${process.env.FAN ? '-fan' : ''}`;
    await p.addStyleTag({ content: '.sn { position: static !important; }' }); // 吸顶的栏在整页图里只留页顶一条
    for (let y = 0, i = 1; y < h; y += SEG, i++) await p.screenshot({ path: `${OUT}${tag}-${String(i).padStart(2, '0')}.png`, fullPage: true, clip: { x: 0, y, width: w, height: Math.min(SEG, h - y) } });
    console.log(tag, '高', h, '段', Math.ceil(h / SEG));
    await c.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
