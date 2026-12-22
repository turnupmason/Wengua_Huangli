// 官网介绍页 site/huangli/img/ 的手机画面与日课单样张（第十轮重写：只拍页面上用到的；浅色、深色各一套，简体、繁体各一套）。
// 首屏、「同一天换件事」、「人在海外」都用同一天：2027-04-17（黄道日，搬家上吉、出远门次吉、签约平、理发凶；通用好时辰只有未时）。
// 规则改了、界面改版了都要重拍，并核对 index.html 里的 alt 与说明；文字和程序对不上时 tests/site-examples.test.ts 会红。资料一律虚构。
// 用法（在 apps/huangli 下，需 Playwright 与 Python 的 Pillow）：
//   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5243
//   HUANGLI_URL=http://127.0.0.1:5243 node ../../docs/site/site-shots.cjs <输出目录>      # ONLY=hero,la 只拍几张
//   python -c "import sys,os;from PIL import Image;d=sys.argv[1];[Image.open(os.path.join(d,f)).convert('RGB').save('../../site/huangli/img/'+f[:-4]+'.webp','WEBP',quality=80,method=6) for f in os.listdir(d) if f.endswith('.png')]" <输出目录>
const { chromium } = require('playwright');
const B = process.env.HUANGLI_URL || 'http://127.0.0.1:5243';
const OUT = (process.argv[2] || '.') + '/';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const scrollTo_ = (sel, gap) => (p) => p.evaluate(([s, g]) => { const e = document.querySelector(s); if (!e) throw Error('没有 ' + s); scrollTo(0, e.getBoundingClientRect().top + scrollY - g); }, [sel, gap]);
// 名、地址、此刻、时区、视口高、准备、截取范围（没有就拍整个视口）
const SHOTS = [
  // 提前几天看 4 月 17 日：图上写日期，不写「今天」（公司首页也用这张，r05-9、r35-4）
  ['hero', '/#/today?d=2027-04-17', '2027-04-12T06:30:00+08:00', 'Asia/Shanghai', 800],
  ['la', '/#/today', '2027-04-17T13:30:00-07:00', 'America/Los_Angeles', 1000, async (p) => {
    await p.evaluate(() => document.querySelectorAll('.app-tabs, .app-top, header').forEach((e) => (e.style.visibility = 'hidden')));
    await scrollTo_('.today-hours', 0)(p);
  }, () => { const s = document.querySelector('.today-hours'); return [Math.max(0, s.getBoundingClientRect().top), s.querySelector('.zl-clock').getBoundingClientRect().bottom + 16]; }],
  // 公司首页（原仓库 WebWelcome.tsx）直接用本目录的 hero.webp、today.webp，它写着「2026 年 12 月 24 日的示例」；只要简体浅色，转 webp 时别的不用收
  ['today', '/#/today', '2026-12-24T06:30:00+08:00', 'Asia/Shanghai', 1000, undefined, () => { const r = document.querySelector('.today-nav').getBoundingClientRect(); return [r.top - 12, r.top + 693]; }],
  ['app-month', '/#/pick?e=banjia&m=2027-04', '2026-12-24T06:30:00+08:00', 'Asia/Shanghai', 800, scrollTo_('.alm-calnav, .alm-cal', 76)],
  ['app-books', '/#/pick?e=banjia&m=2027-04&d=2027-04-29', '2026-12-24T06:30:00+08:00', 'Asia/Shanghai', 800, async (p) => {
    await p.locator('.alm-basis-title', { hasText: /每部[书書]怎/ }).first().click(); await p.waitForTimeout(500);
    await p.evaluate(() => { const e = [...document.querySelectorAll('.alm-basis-title')].find((x) => /每部[书書]怎/.test(x.textContent)); scrollTo(0, e.getBoundingClientRect().top + scrollY - 80); });
  }],
  ['app-dream', '/#/tuisuan/jiemeng?q=' + encodeURIComponent('梦见掉牙'), '2026-12-24T06:30:00+08:00', 'Asia/Shanghai', 800, async (p) => {
    await p.click('form.pro-form button[type=submit]'); await p.waitForSelector('.dj-ans'); await scrollTo_('.dj-ans', 90)(p);
  }],
];
// 日课单样张：五步都定好（虚构，不填家人生日）
const PRO = [{ id: 'site', type: 'zhuangxiu', createdAt: '2026-12-22T00:00:00.000Z', office: '', master: '', client: '', home: true, couple: null, print: { client: true, couple: false }, from: '2027-02', months: 3, finals: [],
  items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'],
  choices: { dongtu: { date: '2027-02-17', hour: '午时' }, anmen: { date: '2027-03-06', hour: '巳时' }, anzao: { date: '2027-04-02', hour: '辰时' }, banjia: { date: '2027-04-17', hour: '未时' }, anchuang: { date: '2027-04-17', hour: '未时' } } }];
// 「能做成图发朋友」三张（第十一轮 r25-9、r38-9）：就是 App 里点「分享图片」出来的那张，原样取；图是纸色，深浅色同一张。
// 图上的二维码跟着网址走：按正式网址打开、内容仍从开发服务器取，码才扫得开（不连外网）
const CARDS = [
  ['card-xiaoliuren', '/#/tuisuan/xiaoliuren', async (p) => { await p.getByPlaceholder(/能不能[过過]/).fill('钥匙丢哪了'); await p.getByRole('button', { name: /起一[课課]/ }).click(); }],
  ['card-jiemeng', '/#/tuisuan/jiemeng?q=' + encodeURIComponent('梦见掉牙'), async (p) => { await p.click('form.pro-form button[type=submit]'); await p.waitForSelector('.dj-ans'); }],
  ['card-today', '/#/today', async () => {}],
];
(async () => {
  const b = await chromium.launch();
  for (const zt of ['jian', 'fan']) for (const [name, url, prep] of CARDS) {
    if (ONLY && !ONLY.includes(name)) continue;
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await c.addInitScript((z) => { try { localStorage.setItem('huangli.zt', z); } catch { /* 私密窗口 */ } }, zt);
    const p = await c.newPage();
    await p.route('https://wengualabs.com/**', async (r) => { const u = new URL(r.request().url()); await r.fulfill({ response: await r.fetch({ url: B + u.pathname.replace(/^\/huangli\/app/, '') + u.search }) }); });
    await p.clock.setFixedTime(new Date('2027-04-17T15:30:00+08:00'));
    await p.goto('https://wengualabs.com/huangli/app' + url); await p.waitForTimeout(4000); await prep(p); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: /^分享[图圖]片/ }).first().click();
    await p.waitForSelector('img[src^="blob:"]', { timeout: 20000 });
    const png = await p.evaluate(async () => { const r = await fetch(document.querySelector('img[src^="blob:"]').src).then((x) => x.arrayBuffer()); let s = ''; new Uint8Array(r).forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); });
    require('fs').writeFileSync(`${OUT}${name}${zt === 'fan' ? '-fan' : ''}.png`, Buffer.from(png, 'base64'));
    console.log(name, zt);
    await c.close();
  }
  for (const zt of ['jian', 'fan']) for (const scheme of ['light', 'dark']) for (const [name, url, now, tz, h, prep, box] of SHOTS) {
    if ((ONLY && !ONLY.includes(name)) || (name === 'today' && (zt === 'fan' || scheme === 'dark'))) continue;
    const c = await b.newContext({ viewport: { width: 390, height: h }, deviceScaleFactor: 2, colorScheme: scheme, locale: 'zh-CN', timezoneId: tz });
    await c.addInitScript((z) => { try { localStorage.setItem('huangli.zt', z); } catch { /* 私密窗口 */ } }, zt);
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date(now));
    await p.goto(B + url); await p.waitForTimeout(6000);
    if (prep) await prep(p);
    await p.waitForTimeout(800);
    const clip = box && await p.evaluate(box);
    const file = `${name}${zt === 'fan' ? '-fan' : ''}${scheme === 'dark' ? '-dark' : ''}`;
    await p.screenshot({ path: `${OUT}${file}.png`, ...(clip ? { clip: { x: 0, y: clip[0], width: 390, height: clip[1] - clip[0] } } : {}) });
    console.log(file, clip ? Math.round(clip[1] - clip[0]) : h);
    await c.close();
  }
  // 日课单：装修入伙的竖排红单（第十轮 p17-8：标题说五步连排，样张就放五步的；纸是红的，深浅色同一张）。先在简体里定稿，再切繁体重开同一张
  if (!ONLY || ONLY.includes('pro')) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 1300 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript((c) => { try { if (!localStorage.getItem('huangli.zt')) localStorage.setItem('huangli.zt', 'jian'); if (!localStorage.getItem('huangli.pro.v1')) localStorage.setItem('huangli.pro.v1', JSON.stringify(c)); } catch { /* 私密窗口 */ } }, PRO);
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00+08:00'));
    await p.goto(B + '/#/pro?c=site'); await p.waitForTimeout(9000);
    for (const s of await p.locator('label.pro-sure input').all()) await s.check();
    await p.click('.pro-final'); await p.waitForTimeout(1500);
    await p.click('#pro-client-1');
    await p.waitForSelector('.print-sheet');
    await p.check('label.ps-style input'); await p.waitForTimeout(800);
    for (const zt of ['jian', 'fan']) {
      if (zt === 'fan') { await p.evaluate(() => localStorage.setItem('huangli.zt', 'fan')); await p.reload(); await p.waitForTimeout(3000); }
      const el = p.locator('.print-sheet');
      await el.screenshot({ path: `${OUT}pro${zt === 'fan' ? '-fan' : ''}.png` });
      console.log('pro', zt, await el.evaluate((e) => [e.offsetWidth, e.offsetHeight]));
    }
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
