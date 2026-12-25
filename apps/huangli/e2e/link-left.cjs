// 带下划线的行内链接折到行首时，字要和这一段的左边线对齐（主线 2026-12-25：签约「1月1日（周五，次吉）」折行后多出 4 像素，按钮默认居中）。
// node e2e/link-left.cjs <地址> [页名含,…] [宽，默认 402] [大|特大|超大]　差 1 像素以上的列出来，退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, only = '', W = '402', FS] = process.argv; if (!BASE) throw new Error('用法：node e2e/link-left.cjs <网址>');
const measure = () => { const out = [], R = document.createRange();
  for (const e of document.querySelectorAll('main .dj-inline, main p a, main p button')) {
    if (!e.checkVisibility() || !/underline/.test(getComputedStyle(e).textDecorationLine)) continue;
    const p = e.closest('p, li, small, dd, summary, div'); if (!p) continue;
    const words = document.createTreeWalker(e, 4); let t, left = Infinity;
    while ((t = words.nextNode())) { if (!t.data.trim() || t.parentElement.closest('.go, .sr')) continue; R.selectNodeContents(t); for (const x of R.getClientRects()) left = Math.min(left, x.left); }
    if (left === Infinity) continue;
    const c = getComputedStyle(p), edge = p.getBoundingClientRect().left + parseFloat(c.paddingLeft) + parseFloat(c.borderLeftWidth), er = e.getBoundingClientRect(), mid = er.top + er.height / 2;
    R.setStart(p, 0); R.setEndBefore(e); // 同一行前面还有字的不算行首
    if ([...R.getClientRects()].some((x) => x.width > 1 && x.top < mid && x.bottom > mid && x.left < left)) continue;
    const off = left - edge; if (Math.abs(off) > 1 && Math.abs(off) < 30 && !(off < 0 && getComputedStyle(e).clipPath !== 'none') /* 书名「《」空着的半格伸在外面，线已裁掉 */) out.push(`差 ${off.toFixed(1)}「${e.textContent.slice(0, 16)}」`); }
  return [...new Set(out)]; };
(async () => { const b = await webkit.launch(), all = {}; const list = STATES.filter((s) => only.split(',').some((n) => s.name.includes(n)));
  for (const st of list) { const o = await open(b, BASE, st, { width: +W, fs: FS }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; }
    for (const x of await o.page.evaluate(measure)) (all[x] ??= []).push(st.name); await o.ctx.close(); }
  await b.close(); const k = Object.entries(all); console.log(k.map(([x, p]) => `${x}　${p.slice(0, 4).join('、')}`).join('\n') || `${list.length} 页，行首的链接都对齐`); process.exit(k.length ? 1 : 0); })();
