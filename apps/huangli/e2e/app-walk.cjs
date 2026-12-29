/**
 * App 那一版逐屏走查（2026-12-24）：装成 iOS 壳，把每一屏截下来（带灵动岛和主屏幕横条的位置），顺手查四件 App 才有的事：
 *   1. 首版不带的三样（小六壬、眼跳耳鸣占、解梦）有没有露出来；推算是不是处处写 17；
 *   2. 网页才有的话（加到主屏幕、Safari、浏览器、网页、无痕、下载、回官网）有没有出现；
 *   3. 页面有没有被撑宽；
 *   4. 贴着屏幕底的东西有没有压进主屏幕横条（下 34），顶栏的字有没有钻到灵动岛下面（上 62）；
 *   5. 能打字、能选的格子字够不够 16：小于 16 的，iPhone 点进去会自己把整页放大。
 * node e2e/app-walk.cjs http://127.0.0.1:6443 <输出目录>   先照 e2e/app-serve.cjs 头上的办法起服务
 * 环境变量：ONLY=名字里含的字（几样用逗号隔开，=名字 是正好这一屏）  W H（默认 402×874）  FS=大|特大|超大  DARK=1  FREE=1（免费）  SHOT=0（不截图）  NOAPI=1|wait（断网、慢网，同 screens.cjs）
 *   SAFE=上,下,左,右 配 TOP、BOTTOM（没有刘海的小屏：W=375 H=667 SAFE=20,0,0,0 TOP=20 BOTTOM=0）。有问题退出码 1。
 */
process.env.APP = '1';
const { webkit } = require('playwright'); const fs = require('fs'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, OUT = '.'] = process.argv; if (!BASE) throw new Error('用法：node e2e/app-walk.cjs <网址> <输出目录>');
const W = +(process.env.W || 402), H = +(process.env.H || 874), TOP = +(process.env.TOP || 62), BOTTOM = +(process.env.BOTTOM || 34);
// 书名、典籍里的原文不算（《周公解梦》《解梦大全》是书；「想梦」那句是典籍里的话）
const GONE = /小六壬|掐指|六宫一览|眼跳|眼皮跳|耳鸣|(?<!周公)解梦(?!大全|灵书|》)|20 ?[样项]/g;
const WEB = /加到主屏幕|添加到主屏幕|主屏幕上|Safari|浏览器|网页|无痕|下载|回官网|刷新页面|刷新一下/g;
exports.GONE = GONE; exports.WEB = WEB;
/** 画上灵动岛和主屏幕横条，截图时看得出有没有压到 */
const chrome = ([top, bottom, , , left = 0]) => { const d = document.createElement('div'); d.id = 'au-chrome'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;pointer-events:none'; d.innerHTML = `<i style="position:absolute;${top < 40 && !left ? 'display:none;' /* 没有刘海的小屏不画 */ : ''}${left ? 'left:14px;top:50%;width:37px;height:126px;margin-top:-63px' /* 横屏：灵动岛在左边 */ : 'left:50%;top:14px;width:126px;height:37px;margin-left:-63px'};border-radius:19px;background:#000"></i><i style="position:absolute;left:0;right:0;top:${top}px;border-top:1px dashed rgba(255,0,80,.5)"></i><i style="position:absolute;left:0;right:0;bottom:${bottom}px;border-top:1px dashed rgba(255,0,80,.5)"></i><i style="position:absolute;${bottom ? '' : 'display:none;'}left:50%;bottom:8px;width:144px;height:5px;margin-left:-72px;border-radius:3px;background:rgba(128,128,128,.9)"></i>`; document.body.append(d); };
exports.chrome = chrome;
/** 这一屏里 App 不该有的东西 */
const look = ([top, bottom, goneSrc, webSrc, left = 0, right = 0]) => {
  for (const x of document.querySelectorAll('.app-site-foot, .acct-site')) x.remove(); // 「回官网」：仿真时页面在 http://127.0.0.1 才露出来，真 App 是 capacitor://（AccountFrame.tsx 的 ON_SITE），不算
  const bad = [], t = document.body.innerText.replace(/[\u200b\u2060]/g, '') /* 排版垫的防拆字符：不去掉，「浏·览·器」这样的词查不出来 */, around = (i) => t.slice(Math.max(0, i - 14), i + 16).replace(/\s+/g, ' ');
  // 典籍里一本书的页面：书里真有「小六壬」这一章（《鳌头通书》卷目），是书的内容，不是入口；通到工具的链接下面另查
  const book = location.hash.startsWith('#/dianji/book');
  for (const m of t.matchAll(new RegExp(goneSrc, 'g'))) if (!(book && m[0] === '小六壬')) bad.push(`露出三样：…${around(m.index)}…`);
  for (const m of t.matchAll(new RegExp(webSrc, 'g'))) bad.push(`网页的话：…${around(m.index)}…`);
  for (const a of document.querySelectorAll('a[href]')) { const h = a.getAttribute('href'); if (/jiemeng|xiaoliuren|zhanyan/.test(h)) bad.push(`链接通到三样：${h} «${a.textContent.trim().slice(0, 16)}»`); if (/^\/|^\.\.?\//.test(h) && a.checkVisibility()) bad.push(`站内相对地址（App 里打不开）：${h} «${a.textContent.trim().slice(0, 16)}»`); }
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`页面变宽 ${document.documentElement.scrollWidth}/${innerWidth}`);
  for (const x of document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=range], [type=file]), select, textarea')) if (x.checkVisibility() && parseFloat(getComputedStyle(x).fontSize) < 16 && (innerWidth <= 700 || matchMedia('(pointer: coarse)').matches) /* 假壳横过来不算触屏，真机按触屏给 16px */) bad.push(`点进去会放大：${x.className || x.name || x.tagName} 字 ${getComputedStyle(x).fontSize}`);
  // 横屏：字和按钮不该伸到灵动岛那一侧、圆角那一侧里
  if (left || right) { let n = 0; for (const x of document.querySelectorAll('.app a, .app button, .app p, .app h1, .app h2, .app li, .app input, .app summary')) { if (n > 2 || !x.checkVisibility() || !x.textContent.trim()) continue; const q = x.getBoundingClientRect(); if (!q.width || q.bottom < 0 || q.top > innerHeight) continue; if (q.left < left - 1 || q.right > innerWidth - right + 1) { n++; bad.push(`横屏伸进两侧安全区（左 ${Math.round(q.left)} 右 ${Math.round(innerWidth - q.right)}）：${x.tagName.toLowerCase()}.${String(x.className).split(' ')[0]} «${x.textContent.trim().slice(0, 12)}»`); } } }
  // 贴底、贴顶的：能点的字和按钮不该落在横条那 34、灵动岛那 62 里
  for (const el of document.querySelectorAll('body *')) { const c = getComputedStyle(el); if (!/fixed|sticky/.test(c.position) || el.id === 'au-chrome' || !el.checkVisibility()) continue; const r = el.getBoundingClientRect(); if (r.height < 2 || r.width < 2) continue;
    // 弹层里能滚的那一块不算：字滚到横条底下是常事，滚到头有留白（.acct-body 的 padding-bottom 带着安全区）
    const rolls = (x) => { for (let p = x.parentElement; p && p !== el.parentElement; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return true; return false; };
    for (const x of el.querySelectorAll('a, button, input, select, summary, b, span, strong, p')) { if (!x.checkVisibility() || !x.textContent.trim() || rolls(x)) continue; const q = x.getBoundingClientRect(); if (!q.height) continue;
      if (c.position === 'fixed' && q.bottom > innerHeight - bottom + 1 && q.top < innerHeight) { bad.push(`压进底部横条 ${Math.round(q.bottom - (innerHeight - bottom))}px：${el.className} «${x.textContent.trim().slice(0, 12)}»`); break; }
      if (q.top < top - 1 && q.bottom > 0 && r.top <= 0) { bad.push(`钻到灵动岛下面 ${Math.round(top - q.top)}px：${el.className} «${x.textContent.trim().slice(0, 12)}»`); break; } } }
  return bad;
};
exports.look = look; exports.ARGS = [TOP, BOTTOM, GONE.source, WEB.source];
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await webkit.launch(), all = [], tag = `${W}${process.env.FS ? '-' + process.env.FS : ''}${process.env.DARK ? '-深' : ''}${process.env.FREE ? '-免费' : ''}`;
  for (const st of STATES.filter((s) => !process.env.ONLY || process.env.ONLY.split(',').some((x) => (x[0] === '=' ? s.name === x.slice(1) : s.name.includes(x))))) {
    const { page, ctx, errs } = await open(b, BASE, st, { width: W, height: H, fs: process.env.FS, dark: !!process.env.DARK });
    if (process.env.FREE || process.env.SAFE) { await ctx.addCookies([...(process.env.FREE ? [{ name: 'au', value: 'free', url: BASE }] : []), ...(process.env.SAFE ? [{ name: 'safe', value: process.env.SAFE, url: BASE }] : [])]); await page.reload(); await page.waitForTimeout(600); for (let i = 0; i < 12; i++) { await page.clock.runFor(400); await page.waitForTimeout(150); } }
    const bad = await page.evaluate(look, exports.ARGS).catch((e) => ['量不了 ' + String(e).slice(0, 80)]);
    if (!process.env.NOAPI && await page.evaluate(() => /连不上|没连上网|正在确认会员资格/.test(document.body.innerText.replace(/[\u200b\u2060]/g, '')))) bad.push('接口没回，这一屏等于没看，重跑'); // 机器太忙时本机接口会超时
    if (errs.length) bad.push('脚本报错 ' + errs.join('｜').slice(0, 200));
    fs.writeFileSync(`${OUT}/${st.name}-${tag}.txt`, await page.evaluate(() => document.body.innerText));
    if (process.env.SHOT !== '0') { await page.evaluate(chrome, exports.ARGS); await page.screenshot({ path: `${OUT}/${st.name}-${tag}.png` }); await page.evaluate(() => document.getElementById('au-chrome').remove()); await page.screenshot({ path: `${OUT}/${st.name}-${tag}-全.png`, fullPage: true }); }
    for (const x of bad) all.push(`[${st.name}] ${x}`);
    await ctx.close();
  }
  await b.close();
  console.log(all.length ? `有 ${all.length} 条\n` + all.join('\n') : 'App 那一版逐屏：没有露出三样、没有网页的话、没被撑宽、没压进安全区');
  process.exit(all.length ? 1 : 0);
})();
