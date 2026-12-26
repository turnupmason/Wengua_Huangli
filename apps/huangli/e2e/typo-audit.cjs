/**
 * 排版体检（2026-12-24，创始人：「排版不能乱，你要去评估」）：把每一页眼睛看得到的字、块、链接量一遍，
 * 列出全站一共用了几种字号、字重、行距、颜色、圆角、左边线、块间距、行内链接样子——哪一种只在一两处出现，多半就是乱的地方。
 * node e2e/typo-audit.cjs <地址> <输出目录>   环境变量：ONLY=页名,页名  FS=大|特大|超大  W=宽  DARK=1  JOBS=6
 * 约一分钟。CHECK=1：有不在规矩里的（docs/decisions/0046 第七节）就列出来，退出码 1。
 * 量别的状态（填完、出了结果的页）：const { measure, judge } = require('./typo-audit.cjs'); judge(await page.evaluate(measure)) 给出不合规矩的那几条。
 */
const { webkit } = require('playwright'); const fs = require('fs'); const { STATES, open } = require('./screens.cjs');
// 规矩：字号、字重、行距、圆角、按钮输入框只许这几种（月历格、印章、大日期、底栏在 measure 里已经不算）
const ALLOW = {
  fs: /^(13|14|15|17) 黑$|^(15|17|20|24) 宋$/, fw: /^(400|600) [黑宋]$|^900 /, lh: /×1\.[0234568]0$/, radius: /^(4|10|12|16|99)$/,
<<<<<<< HEAD
  btn: /^输入 400 16 圆10 高4[48]$|^(实底|浅底) (400|600) 15 圆10 高54$|^(浅底|只框) 600 15 圆10 高60$|^浅底 600 17 圆10 高52$|^只框 600 15 圆10 高48$|^(实底|浅底|只框|只字) (400|600) 15 圆10 高44$|^实底 600 17 圆10 高52$|^只框 600 17 圆10 高52$|^实底 600 15 圆10 高48$|^只[字框] 400 14 圆10 高34$|^只框 400 14 圆4 高26$|^浅底 400 15 圆12 高5[02]$|^浅底 600 15 圆10 高46$|^浅底 400 14 圆4 高24$/, // 只框 52：主按钮还不能点时不填色（「发给家人」没选人）；输入高 44：月历卡里「哪天考」那格，和旁边的钮齐；高 54：两行的钮（我家九宫格「这个月」）；高 60：定过日子的常看几件（「理发 1月11日 定了」日期和「定了」各一行）；浅底、只框 17：还不能点的「定稿」（虚线空框）；只框 48：「急救 120」。最后一种：句子里的等级小标签（.leaf-yi-tier），跟着那行字走
=======
  btn: /^输入 400 16 圆10 高4[48]$|^(实底|浅底) (400|600) 15 圆10 高54$|^(浅底|只框) 600 15 圆10 高60$|^(浅底|只框) 600 17 圆10 高52$|^只框 600 15 圆10 高48$|^(实底|浅底|只框|只字) (400|600) 15 圆10 高44$|^实底 600 17 圆10 高52$|^实底 600 15 圆10 高48$|^只[字框] 400 14 圆10 高34$|^只框 400 14 圆4 高(26|32)$|^浅底 400 15 圆12 高5[02]$|^浅底 600 15 圆10 高46$|^浅底 400 14 圆4 高24$/, // 输入高 44：月历卡里「哪天考」那格，和旁边的钮齐；高 54：两行的钮（我家九宫格「这个月」）；高 60：定过日子的常看几件（「理发 1月11日 定了」日期和「定了」各一行）；浅底、只框 17：还不能点的「定稿」（虚线空框）；只框 48：「急救 120」；圆 4 高 32：典籍吉日表里一格格的干支。最后一种：句子里的等级小标签（.leaf-yi-tier），跟着那行字走
>>>>>>> claude/r11-he
};
const NAME = { fs: '字号', fw: '字重', lh: '折行的字块行距', radius: '圆角', btn: '按钮输入框' };
// 360 宽以下：事项格子、「今天」「看周六」按钮字收到 14（15 放不下三个一排），高仍 44；今日总评那句矮屏也收到 14（第六轮 H-01，四样留在第一屏）
const NARROW = +(process.env.W || 402) < 360 ? /^(浅底|只框|只字) (400|600) 14 圆10 高44$|^14 宋$|^11 黑$/ : /^$/; // 11：顺不顺月历「11/23」，格子只有 33 宽，13 就伸出去
// 大、特大、超大：字和按钮按比例放大，首屏还特意收过几处，拿标准那把尺子量全是误报，只看字重、圆角、切掉（真机超大 233 屏全报没过）
const judge = (m) => [...Object.entries(ALLOW).filter(([k]) => !m.big || k === 'fw' || k === 'radius').flatMap(([k, rx]) => Object.entries(m[k] ?? {}).filter(([v]) => !rx.test(v) && !NARROW.test(v)).map(([v, x]) => `${NAME[k]} ${v}：${x.at}`)), ...(m.clip ?? []).map((c) => '切掉出屏 ' + c)];
const measure = () => {
  const root = document.querySelector('main') ?? document.body, R = (n, k = 1) => Math.round(n / k) * k;
  const seen = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05 && el.checkVisibility?.() !== false /* 收起来的折叠里的不算 */; };
  const path = (el) => { const one = (e) => e.tagName.toLowerCase() + [...e.classList].slice(0, 3).map((c) => '.' + c).join(''); return `${el.parentElement ? one(el.parentElement) + ' > ' : ''}${one(el)}`; };
  // 颜色对回设计里的名字
  const probe = document.createElement('i'); root.append(probe);
  const names = {}; for (const v of ['mo', 'mo-2', 'mo-3', 'ji', 'xiong', 'amber', 'zhu-bg', 'on-zhu', 'on-ji', 'jin', 'card', 'leaf', 'xuan']) { probe.style.color = `var(--${v})`; names[getComputedStyle(probe).color] ??= v; } probe.style.color = 'var(--zhu-bg)'; const names0 = { zhu: getComputedStyle(probe).color }; probe.remove();
  // 本来就能横着滑的一排、只给读屏听的字，不算切掉
  const slides = (el) => { for (let e = el; e && e !== root; e = e.parentElement) { const c = getComputedStyle(e); if (/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 2 || c.clipPath !== 'none' || e.classList.contains('sr')) return true; } return false; };
  const out = { fs: {}, fw: {}, lh: {}, color: {}, ls: {}, left: {}, radius: {}, pad: {}, gap: {}, link: {}, btn: {}, head: {}, clip: [], big: parseFloat(getComputedStyle(document.documentElement).fontSize) > 16.5 };
  const add = (bag, key, el, text) => { const at = `${path(el)} «${(text ?? el.textContent).trim().replace(/\s+/g, ' ').slice(0, 18)}»`, x = (bag[key] ??= { n: 0, at, ats: {} }); x.n++; const p = path(el); if (Object.keys(x.ats).length < 30) x.ats[p] ??= at.split(' «')[1]; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), firstOf = new Set(), lhSeen = new Set();
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.trim(), el = n.parentElement; if (!t || !seen(el) || el.closest('.sr, [aria-hidden=true], script, style, textarea' /* 多行输入框里打的字算输入框（16），在下面「按钮输入框」里量 */)) continue;
    const c = getComputedStyle(el), px = parseFloat(c.fontSize), serif = /Serif|Songti|STSong/.test(c.fontFamily.split(',')[0]);
    if (!el.closest('.alm-grid, .seal, .seal-key, .leaf-yiji i, .leaf-day, .pick-stamp, .today-step, .print-sheet' /* 打印的单子是纸上的一套字号（pt），e2e/results/pro.cjs 另量 */)) add(out.fs, `${R(px, 0.5)}${serif ? ' 宋' : ' 黑'}`, el, t); /* 月历格、印章、大日期、箭头各成一套，不算进字号 */ add(out.fw, `${c.fontWeight}${serif ? ' 宋' : ' 黑'}`, el, t);
    // 行距只量折成两行以上的字块：同一种字号，全站该是一种行距
    { let blk = el; while (blk !== root && /^inline/.test(getComputedStyle(blk).display)) blk = blk.parentElement; const bc = getComputedStyle(blk), lh = bc.lineHeight === 'normal' ? NaN : parseFloat(bc.lineHeight);
      if (!lhSeen.has(blk) && !blk.closest('.alm-grid, .print-sheet, table')) { lhSeen.add(blk); const rg = document.createRange(); rg.selectNodeContents(blk); if (new Set([...rg.getClientRects()].filter((q) => q.width > 2).map((q) => Math.round(q.top / 6))).size >= 2 && blk.children.length === [...blk.children].filter((x) => /^inline/.test(getComputedStyle(x).display)).length) add(out.lh, `${R(parseFloat(bc.fontSize), 0.5)}${/Serif|Songti/.test(bc.fontFamily.split(',')[0]) ? '宋' : '黑'} ×${lh ? (lh / parseFloat(bc.fontSize)).toFixed(2) : 'normal'}`, blk); } }
    add(out.color, names[c.color] ?? c.color, el, t); if (c.letterSpacing !== 'normal' && c.letterSpacing !== '0px') add(out.ls, `${(parseFloat(c.letterSpacing) / px).toFixed(3)}em`, el, t);
    // 一块字的头一行从哪里起
    let blk = el; while (blk !== root && /^inline/.test(getComputedStyle(blk).display)) blk = blk.parentElement;
    if (!firstOf.has(blk)) { firstOf.add(blk); const r = document.createRange(); r.selectNodeContents(n); const q = r.getClientRects()[0]; if (q && getComputedStyle(blk).textAlign !== 'center' && q.left < innerWidth * 0.6) add(out.left, String(R(q.left)), el, t); }
  }
  for (const el of root.querySelectorAll('*')) {
    if (!seen(el)) continue; const c = getComputedStyle(el), r = el.getBoundingClientRect();
    const box = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && parseFloat(c.borderLeftWidth) > 0;
    if (box && r.width > 40 && parseFloat(c.borderTopLeftRadius) > 0 && !el.closest('.alm-grid') /* 今天那个圆圈，放大后超过 40 */) add(out.radius, String(Math.min(R(parseFloat(c.borderTopLeftRadius)), 99)), el);
    if (box && r.width > innerWidth * 0.7 && parseFloat(c.borderTopLeftRadius) >= 10) add(out.pad, `左${R(parseFloat(c.paddingLeft))} 上${R(parseFloat(c.paddingTop))}`, el);
<<<<<<< HEAD
    if (!slides(el) && el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(c.overflowX) && el.textContent.trim()) { /* 伸出去的要是看得见的字、块；把点按区撑大的 ::after 不算（今日卡超大字报过「多出 3」，图上什么也没少） */ const g = document.createRange(), edge = r.right - parseFloat(c.borderRightWidth) + 1, who = [...el.querySelectorAll('*')].find((x) => { if (!x.checkVisibility() || x.closest('.sr') || !x.textContent.trim()) return false; if (x.getBoundingClientRect().right > edge) return true; g.selectNodeContents(x); return [...g.getClientRects()].some((q) => q.width > 0 && q.right > edge); }); g.selectNodeContents(el); if (who || [...g.getClientRects()].some((q) => q.width > 0 && q.right > edge)) out.clip.push(`${path(el)} «${el.textContent.trim().slice(0, 24)}» 多出 ${el.scrollWidth - el.clientWidth}${who ? `（${path(who)}）` : ''}`); }
=======
    if (!slides(el) && !el.matches('.dj-reading > span') /* 典籍阅读条上的小节名：定好一行，放不下写「…」 */ && el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(c.overflowX) && el.textContent.trim()) out.clip.push(`${path(el)} «${el.textContent.trim().slice(0, 24)}» 多出 ${el.scrollWidth - el.clientWidth}`);
>>>>>>> claude/r11-he
    if (!slides(el) && r.right > innerWidth + 1 && r.width < innerWidth && el.textContent.trim() && !el.children.length) out.clip.push(`${path(el)} «${el.textContent.trim().slice(0, 24)}» 出屏 ${Math.round(r.right - innerWidth)}`);
    // 小标签、按钮里的字压在框边上（缩进会从外面那层传进来，2026-12-24 书单「有原文」）
    if (box && parseFloat(c.borderTopLeftRadius) > 0 && r.height < 60 && !slides(el)) for (const t of el.childNodes) { if (t.nodeType !== 3 || !t.data.trim()) continue; const g = document.createRange(); g.selectNodeContents(t); const q = [...g.getClientRects()].filter((x) => x.width > 2), L = Math.min(...q.map((x) => x.left)) - r.left, E = r.right - Math.max(...q.map((x) => x.right)); if (q.length && (L < 1 || E < 1)) { out.clip.push(`${path(el)} «${t.data.trim().slice(0, 24)}» 字压到框边（左 ${R(L)} 右 ${R(E)}）`); break; } }
    // 有框、有底的按钮长什么样；标题长什么样
    if (el.matches('a, button, summary, select, input:not([type=checkbox], [type=radio]), textarea') && box && r.height < 60 && (el.matches('select, input, textarea') || el.textContent.trim().length > 1) && !el.closest('.alm-grid, .alm-ym, .shun-cal, .app-tabbar')) add(out.btn, `${el.matches('select, input, textarea') ? '输入' : c.backgroundColor === names0.zhu ? '实底' : c.backgroundColor !== 'rgba(0, 0, 0, 0)' ? '浅底' : parseFloat(c.borderTopWidth) && c.borderTopColor !== 'rgba(0, 0, 0, 0)' ? '只框' : '只字'} ${c.fontWeight} ${R(parseFloat(c.fontSize), 0.5)}${/Serif|Songti/.test(c.fontFamily.split(',')[0]) ? '宋' : ''} 圆${Math.min(R(parseFloat(c.borderTopLeftRadius)), 99)} 高${R(r.height, 2)}`, el);
    if (el.matches('h1, h2, h3, h4') && !el.closest('.sr') && el.textContent.trim()) add(out.head, `${el.tagName.toLowerCase()} ${R(parseFloat(c.fontSize), 0.5)}${/Serif|Songti/.test(c.fontFamily.split(',')[0]) ? '宋' : '黑'} ${c.fontWeight} ${names[c.color] ?? c.color}`, el);
    // 上下相邻两块隔多远
    const next = el.nextElementSibling, pc = el.parentElement && getComputedStyle(el.parentElement);
    if (next && seen(next) && pc && !/row/.test(pc.flexDirection + (pc.display.includes('flex') ? '' : 'x')) && !/^inline/.test(c.display) && !/^inline/.test(getComputedStyle(next).display) && pc.display !== 'grid') { const g = R(next.getBoundingClientRect().top - r.bottom); if (g > 0 && g < 60 && r.width > 80) add(out.gap, String(g), next); }
    // 行内的链接长什么样
    if (el.matches('a, button') && /^inline/.test(c.display) && r.height < 40 && c.backgroundColor === 'rgba(0, 0, 0, 0)' && parseFloat(c.borderTopWidth) === 0 && el.textContent.trim()) add(out.link, `${c.textDecorationLine === 'underline' ? '有线' : '没线'} ${names[c.color] ?? c.color} ${c.fontWeight} ${el.querySelector('.go') || /›\s*$/.test(el.textContent) ? '带›' : '不带›'} ${R(parseFloat(c.fontSize), 0.5)}`, el);
  }
  return out;
};
module.exports = { measure, judge };
if (require.main === module) (async () => {
  const [,, BASE, OUT = '.'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
  const only = (process.env.ONLY || '').split(',').filter(Boolean), W = +(process.env.W || 402);
  const b = await webkit.launch(), q = STATES.filter((s) => !only.length || only.includes(s.name)), all = {}, pages = {};
  await Promise.all(Array.from({ length: +(process.env.JOBS || 6) }, async () => {
    for (let st; (st = q.shift());) { const { page, ctx } = await open(b, BASE, st, { width: W, height: 874, fs: process.env.FS, dark: !!process.env.DARK }); await page.waitForTimeout(600);
      const m = await page.evaluate(measure).catch((e) => ({ err: String(e).slice(0, 200) })); pages[st.name] = m; await ctx.close(); }
  }));
  await b.close();
  for (const [name, m] of Object.entries(pages)) for (const [k, bag] of Object.entries(m)) { if (k === 'clip' || k === 'err') continue; for (const [v, x] of Object.entries(bag)) { const a = ((all[k] ??= {})[v] ??= { n: 0, pages: new Set(), at: `${name}：${x.at}` }); a.n += x.n; a.pages.add(name); } }
  const T = { fs: '字号', fw: '字重', lh: '折行的字块：字号 × 行距', color: '字的颜色', ls: '字距', left: '一块字从左边第几个像素起', radius: '圆角', pad: '整宽卡片的内边距', gap: '上下两块的间距', link: '行内链接的样子', btn: '按钮、输入框的样子（月历格、底栏不算）', head: '标题的样子' };
  let txt = `排版体检 ${BASE} 宽 ${W}${process.env.FS ? ' 字号 ' + process.env.FS : ''}${process.env.DARK ? ' 深色' : ''}，${Object.keys(pages).length} 页\n`;
  for (const [k, title] of Object.entries(T)) { const rows = Object.entries(all[k] ?? {}).sort((a, b) => b[1].n - a[1].n); txt += `\n== ${title}：${rows.length} 种\n` + rows.map(([v, x]) => `  ${v.padEnd(26)} ${String(x.n).padStart(6)} 处 ${String(x.pages.size).padStart(2)} 页  ${x.pages.size <= 3 ? x.at : ''}`).join('\n') + '\n'; }
  const clips = Object.entries(pages).flatMap(([n, m]) => (m.clip ?? []).map((c) => `  ${n}：${c}`).concat(m.err ? [`  ${n}：量不了 ${m.err}`] : []));
  txt += `\n== 字被切掉、出屏：${clips.length} 处\n${clips.join('\n')}\n\n== 各页左边线、间距各几种\n` + Object.entries(pages).map(([n, m]) => `  ${n.padEnd(16)} 左边线 ${Object.keys(m.left ?? {}).length}：${Object.entries(m.left ?? {}).sort((a, b) => a[0] - b[0]).map(([v, x]) => `${v}×${x.n}`).join(' ')}`).join('\n') + '\n';
  fs.writeFileSync(`${OUT}/typo.txt`, txt); fs.writeFileSync(`${OUT}/typo.json`, JSON.stringify(pages));
  console.log(Object.entries(T).map(([k, t]) => `${t} ${Object.keys(all[k] ?? {}).length} 种`).join('；') + `；切掉出屏 ${clips.length} 处`);
  if (process.env.CHECK) { const bad = Object.entries(pages).flatMap(([n, m]) => judge(m).map((x) => `${n}：${x}`)); console.log(bad.length ? `不合规矩 ${bad.length} 条\n` + bad.join('\n') : '都合规矩'); process.exit(bad.length ? 1 : 0); }
})();
