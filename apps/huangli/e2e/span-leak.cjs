// 排版用的小 span（tidy 生成的 .alm-nw、.pq-l、.pq-r、.zw）对样式应当是透明的：字号、颜色、粗细跟父元素一样，本身是行内的、没有边距底色。
// `.alm-legend span { display: inline-flex }` 这类宽选择器会把它们变成小盒子（「（」后面就能断行）、染色、改字号（书名半大半小）。这里逐屏量出真被改了的。
// 用法：node e2e/span-leak.cjs <地址> [页名,…|all] [宽]　FS、DARK 同 screens.cjs；RESULTS=1 连推算结果页一起查。有被改的退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all', W = '402'] = process.argv;
const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
(async () => { const b = await webkit.launch(); const hit = new Map();
  const list = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n)));
  for (const st of list) { let o = null; for (let i = 0; i < 2 && !o; i++) o = await open(b, BASE, st, { width: +W, fs: process.env.FS, dark: !!process.env.DARK }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; } const { page, ctx } = o;
    if (st.run) await st.run(page, R).then(() => R.settle(page)).catch(() => {}); else await page.waitForTimeout(1200);
    await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
    const got = await page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('.app :is(.alm-nw, .pq-l, .pq-r, .zw)')) { if (!e.checkVisibility() || e.closest('svg') || (e.classList.contains('alm-nw') && (e.className !== 'alm-nw' || e.tagName !== 'SPAN')) /* 另带名字的（.pb-d、.seal、.leaf-tier）是有意借用「不拆行」，各有各的样子 */) continue; const p = e.parentElement, a = getComputedStyle(e), z = getComputedStyle(p); const bad = [];
        if (!/^inline(-block)?$/.test(a.display) /* inline-block 是有意的「尽量不拆、放不下才折」 */ && !/flex|grid/.test(z.display)) bad.push(`display:${a.display}`);
        for (const k of ['fontSize', 'fontWeight', 'fontFamily', 'color', 'lineHeight', 'letterSpacing']) if (a[k] !== z[k] && !(k === 'letterSpacing' && e.classList.contains('pq-r')) /* 标点收半格用字距，D-0047 第 207 条 */) bad.push(`${k}:${a[k]}≠${z[k]}`);
        if (parseFloat(a.paddingBlockStart) || parseFloat(a.paddingBlockEnd) || parseFloat(a.marginBlockStart) || parseFloat(a.marginBlockEnd) || parseFloat(a.borderTopWidth) || parseFloat(a.borderLeftWidth)) bad.push('有边距或边线');
        if (!/rgba\(0, 0, 0, 0\)|transparent/.test(a.backgroundColor)) bad.push(`底色:${a.backgroundColor}`);
        if (bad.length) { const chain = []; for (let x = e; x && chain.length < 3; x = x.parentElement) chain.push(`${x.tagName.toLowerCase()}${x.className && typeof x.className === 'string' ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`); out.push([chain.reverse().join(' > ') + ' ｜ ' + bad.join('，'), (p.innerText || '').replace(/\s+/g, ' ').slice(0, 26)]); } }
      return out; });
    for (const [k, eg] of got) { const h = hit.get(k) ?? { n: 0, where: new Set(), eg }; h.n++; if (h.where.size < 3) h.where.add(st.name); hit.set(k, h); }
    await ctx.close(); }
  console.log(`量了 ${list.length} 屏`);
  for (const [k, h] of hit) console.log(`✗ ${k}\n    ${h.n} 个：${[...h.where].join('、')} ｜ 例：${h.eg}`);
  if (!hit.size) console.log('排版 span 都是透明的');
  await b.close(); process.exit(hit.size ? 1 : 0); })();
