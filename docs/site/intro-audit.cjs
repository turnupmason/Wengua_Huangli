// 介绍页体检：字号、字重、行距、字距、圆角各有几种；点得到的够不够 44；横向出不出屏；段尾剩不剩一两个字；行首有没有不该在行首的标点；
// 图有没有宽高、是不是大太多；键盘能不能走完、焦点看不看得见；标题层级。规矩照 docs/decisions/0046 第七节，介绍页自己的那一套写在下面 ALLOW 里。
// 用法（先照 intro-serve.cjs 开好预览）：node docs/site/intro-audit.cjs [输出目录]
//   环境变量：URL=http://127.0.0.1:6431/huangli/  W=320,375,402,768,1280  DARK=1  OPEN=1（折叠都展开再量）  CHECK=1（有不合规矩的退出码 1）
// 最后另用 Chromium 量一遍「页面跳不跳」（CLS，WebKit 不报这个数）：慢字体、首屏那张答案卡晚到，都不该把下面的内容顶下去。
// 本机 WebKit 只算预筛；真机以 iOS 模拟器为准。
const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const URL_ = process.env.URL || 'http://127.0.0.1:6431/huangli/', OUT = process.argv[2];
const WS = (process.env.W || '320,375,402,768,1280').split(',').map(Number);
// 介绍页的一套（页面样式开头那段注释；tests/site-facts.test.ts 对着样式表核，这里对着画出来的核）：
// 黑体 13／14／15／17（「+」「›」两个记号 24），宋体 15／17／20／24，大标题 28／34／44；字重只有 400、600。
// 例外四处，量的时候跳过：顶栏标志、示例里的大日期数字、三选一里那层 8 的圆角、手机外框 30 的圆角。
const ALLOW = {
  fs: /^(13|14|15|17|24) 黑$|^(15|17|20|24|28|34|44) 宋$/,
  fw: /^(400|600) [黑宋]$/,
  lh: /^1\.(2|3|4|5|6|8)$/,
  ls: /^(0\.04|0\.08)em$/,
  radius: /^(4|10|12|16|99)$/,
};
const NAME = { fs: '字号', fw: '字重', lh: '折行的字块行距', ls: '字距', radius: '圆角' };

const measure = () => {
  const R = (n, k = 1) => Math.round(n / k) * k, CJK = /[\u3400-\u9fff]/;
  const seen = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05 && el.checkVisibility?.() !== false; };
  const path = (el) => { const one = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].filter((c) => !/^k[tw]$/.test(c)).slice(0, 2).map((c) => '.' + c).join(''); return `${el.parentElement ? one(el.parentElement) + ' > ' : ''}${one(el)}`; };
  const say = (el, t) => `${path(el)} «${(t ?? el.textContent).trim().replace(/\s+/g, ' ').slice(0, 20)}»`;
  const out = { fs: {}, fw: {}, lh: {}, ls: {}, radius: {}, left: {}, tap: [], over: [], orphan: [], lineStart: [], img: [], heads: [], focus: [], width: document.documentElement.scrollWidth };
  const add = (bag, key, el, t) => { const x = (bag[key] ??= { n: 0, at: say(el, t) }); x.n++; };
  const blockOf = (el) => { let b = el; while (b !== document.body && /^inline/.test(getComputedStyle(b).display)) b = b.parentElement; return b; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), lhSeen = new Set(), leftSeen = new Set();
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.trim(), el = n.parentElement; if (!t || !seen(el) || el.closest('script, style, [aria-hidden=true], .sample-day b, .sn-brand')) continue; // 大日期、标志是例外
    const c = getComputedStyle(el), px = parseFloat(c.fontSize), serif = /Serif|Songti|STSong|Times/.test(c.fontFamily.replace(/'?WenguaDot'?,\s*/, '').split(',')[0]);
    add(out.fs, `${R(px, 0.5)} ${serif ? '宋' : '黑'}`, el, t); add(out.fw, `${c.fontWeight} ${serif ? '宋' : '黑'}`, el, t);
    if (c.letterSpacing !== 'normal' && parseFloat(c.letterSpacing)) add(out.ls, `${(parseFloat(c.letterSpacing) / px).toFixed(2)}em`, el, t);
    const blk = blockOf(el), bc = getComputedStyle(blk);
    const rg = document.createRange(); rg.selectNodeContents(blk);
    const lines = [...new Set([...rg.getClientRects()].filter((q) => q.width > 2 && q.height < parseFloat(bc.fontSize) * 2.4).map((q) => Math.round(q.top / 4)))].length;
    if (!lhSeen.has(blk)) { lhSeen.add(blk); if (lines >= 2 && !blk.closest('table') && [...blk.children].every((k) => /^inline/.test(getComputedStyle(k).display))) add(out.lh, (parseFloat(bc.lineHeight) / parseFloat(bc.fontSize)).toFixed(1), blk); }
    if (!leftSeen.has(blk)) { leftSeen.add(blk); const r1 = document.createRange(); r1.selectNodeContents(n); const q = r1.getClientRects()[0]; if (q && !/center|right|end/.test(bc.textAlign) && q.left < innerWidth * 0.45 && !blk.closest('.sn, .looks-row, table, .gfoot')) add(out.left, String(R(q.left)), el, t); }
  }
  // 段尾孤字、行首标点：一行一行量
  for (const blk of document.querySelectorAll('main p, main li, main dd, main summary, main h1, main h2, main h3, main h4, main figcaption, main td, main th')) {
    if (!seen(blk) || blk.querySelector('p, li, dd, h1, h2, h3, h4, table, details, img') || /flex|grid/.test(getComputedStyle(blk).display)) continue; // 弹性排版的块里是几样东西，不是一段话
    const tw = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT), rows = new Map();
    for (let n; (n = tw.nextNode());) for (let i = 0; i < n.data.length; i++) {
      if (/\s/.test(n.data[i])) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0]; if (!q || !q.width) continue;
      const mid = q.top + q.height / 2; // 中线落在哪一行的上下之间就算哪一行（一行里字号不一样也分得对）
      const row = [...rows.values()].find((x) => mid > x.top && mid < x.bottom) ?? rows.set(rows.size, { top: q.top, bottom: q.bottom, cs: [] }).get(rows.size - 1);
      row.cs.push([q.left, n.data[i]]);
    }
    const ls = [...rows.values()].sort((a, b) => a.top - b.top).map((x) => x.cs.sort((a, b) => a[0] - b[0]).map((c) => c[1]).join(''));
    if (ls.length < 2) continue;
    const last = ls[ls.length - 1].replace(/[\s，。、；：！？）」』》”’.,;:!?)›]/g, '');
    if (CJK.test(last) && [...last].length <= 2 && !blk.closest('.cmp, .more, .ask-list' /* 对照表的格子；很窄时四个字的格子有意折成两行各两个字 */)) out.orphan.push(`${say(blk)} 末行「${ls[ls.length - 1]}」`);
    ls.slice(1).forEach((l) => { if (/^[，。、；：！？）」』》”’]/.test(l)) out.lineStart.push(`${say(blk)} 行首「${l.slice(0, 4)}」`); });
  }
  for (const el of document.querySelectorAll('*')) {
    if (!seen(el)) continue; const c = getComputedStyle(el), r = el.getBoundingClientRect();
    const box = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && parseFloat(c.borderLeftWidth) > 0);
    if (box && r.width > 30 && parseFloat(c.borderTopLeftRadius) > 0 && !el.matches('.sample-switch button, .phone')) add(out.radius, String(Math.min(R(parseFloat(c.borderTopLeftRadius)), 99)), el);
    const scrolls = el.closest('.looks-row');
    if (!scrolls && r.right > innerWidth + 1 && r.width <= innerWidth && el.textContent.trim() && !el.children.length) out.over.push(`${say(el)} 出屏 ${Math.round(r.right - innerWidth)}`);
    // 能点的：句子里的小字链接不算（规矩里的例外），别的要够 44
    if (el.matches('a, button, summary, select, input') && !el.closest('[hidden]')) {
      const inline = el.matches('a') && c.display === 'inline' && el.parentElement.matches('p, li, dd, td, span, small') && el.parentElement.textContent.trim().length > el.textContent.trim().length + 4;
      const whole = getComputedStyle(el, '::after').position === 'absolute' ? el.closest('li, figure, div')?.getBoundingClientRect() : null; // 「整张都能点」的：链接铺满整张卡
      const box2 = whole ?? r;
      if (!inline && (box2.height < 43.5 || box2.width < 43.5)) out.tap.push(`${say(el)} ${R(box2.width)}×${R(box2.height)}`);
    }
    if (el.matches('img')) { const need = el.getAttribute('width') && el.getAttribute('height'); const k = el.naturalWidth / (r.width * 3); if (!need) out.img.push(`${el.getAttribute('src')} 没写宽高`); if (!el.alt && !el.closest('a')?.textContent.trim()) out.img.push(`${el.getAttribute('src')} 没有 alt`); if (k > 1.6) out.img.push(`${el.getAttribute('src')} 原图 ${el.naturalWidth} 宽，页面上只用 ${R(r.width)}（三倍屏的 iPhone 要 ${R(r.width * 3)}）`); }
    if (el.matches('h1, h2, h3, h4')) out.heads.push(`${el.tagName.toLowerCase()} ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}`);
  }
  return out;
};
const judge = (m) => [
  ...Object.entries(ALLOW).flatMap(([k, rx]) => Object.entries(m[k]).filter(([v]) => !rx.test(v)).map(([v, x]) => `${NAME[k]} ${v}（${x.n} 处）：${x.at}`)),
  ...m.tap.map((x) => '不够 44：' + x), ...m.over.map((x) => '出屏：' + x), ...m.orphan.map((x) => '段尾孤字：' + x), ...m.lineStart.map((x) => '行首标点：' + x), ...m.img.map((x) => '图：' + x), ...m.focus.map((x) => '焦点看不见：' + x),
  ...(m.width > m.vw ? [`整页比屏宽：${m.width} > ${m.vw}`] : []),
];
(async () => {
  const b = await webkit.launch(); let bad = 0; const all = {};
  for (const w of WS) {
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, colorScheme: process.env.DARK ? 'dark' : 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+08:00'));
    await p.goto(URL_, { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: 'p, li, dd, summary { text-wrap-style: auto; }' }); // 苹果上不用 pretty（页面里靠 @supports 分开），本机的 WebKit 分不出来，这里照苹果的量
    if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await p.evaluate(async () => { await Promise.all([...document.images].map((im) => { im.loading = 'eager'; return im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }); })); await document.fonts.ready; });
    await p.waitForTimeout(800);
    const m = await p.evaluate(measure); m.vw = w;
    const j = judge(m); bad += j.length; all[w] = m;
    console.log(`\n== ${w} 宽${process.env.DARK ? ' 深色' : ''}${process.env.OPEN ? ' 全展开' : ''}`);
    for (const k of Object.keys(NAME)) console.log(`${NAME[k]} ${Object.keys(m[k]).length} 种：${Object.entries(m[k]).sort((a, z) => z[1].n - a[1].n).map(([v, x]) => `${v}×${x.n}`).join('  ')}`);
    console.log(`左边线 ${Object.keys(m.left).length} 条：${Object.entries(m.left).sort((a, z) => z[1].n - a[1].n).slice(0, 8).map(([v, x]) => `${v}×${x.n}`).join('  ')}`);
    console.log(j.length ? j.map((x) => '  ✗ ' + x).join('\n') : '  都合规矩');
    await c.close();
  }
  await b.close();
  // 页面跳不跳：字体故意晚 1.2 秒到、首屏预告晚 1.5 秒到，量到 4 秒
  const cb = await chromium.launch();
  for (const w of WS) {
    const c = await cb.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+08:00'));
    await p.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); await r.continue().catch(() => {}); });
    await p.route('**/api/almanac/teaser?*', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
    await p.addInitScript(() => { window.__cls = 0; window.__shift = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shift.push(e.value.toFixed(4) + ' ' + (e.sources || []).map((x) => x.node && (x.node.className || x.node.nodeName)).slice(0, 2).join(',')); } }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(URL_, { waitUntil: 'load' }); await p.waitForTimeout(4000);
    const cls = await p.evaluate(() => [window.__cls, window.__shift]);
    console.log(`${w} 宽 页面跳动 CLS ${cls[0].toFixed(4)}${cls[1].length ? '：' + cls[1].slice(0, 4).join('；') : ''}`);
    if (cls[0] > 0.02) { bad++; console.log('  ✗ 页面跳了（过 0.02）'); }
    (all[w] ??= {}).cls = cls[0];
    // 键盘走一遍（Chromium 按 Tab 就走链接；WebKit 要另开系统设置）：每一站都要看得见焦点框，能点的都走得到
    if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const stops = await p.evaluate(() => [...document.querySelectorAll('a[href], button, summary, select, [tabindex="0"]')].filter((e) => e.checkVisibility?.() !== false && !e.closest('[hidden]')).length);
    const seenStops = new Set(), dim = [];
    for (let i = 0; i < stops + 5; i++) {
      await p.keyboard.press('Tab');
      const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e); return { k: e.tagName + '|' + (e.getAttribute('href') || e.id || e.textContent.trim().slice(0, 16)) + '|' + Math.round(e.getBoundingClientRect().top + scrollY), ok: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2, t: e.textContent.trim().slice(0, 16) }; });
      if (!f || seenStops.has(f.k)) continue; seenStops.add(f.k); if (!f.ok) dim.push(f.t);
    }
    console.log(`${w} 宽 键盘走到 ${seenStops.size}/${stops} 站${dim.length ? '；焦点看不见：' + dim.join('、') : ''}`);
    if (seenStops.size < stops || dim.length) { bad++; console.log('  ✗ 键盘没走全，或焦点框看不见'); }
    await c.close();
  }
  await cb.close();
  if (OUT) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/intro-audit${process.env.DARK ? '-dark' : ''}${process.env.OPEN ? '-open' : ''}.json`, JSON.stringify(all, null, 1)); }
  if (process.env.CHECK && bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
