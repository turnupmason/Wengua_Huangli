/**
 * 字伸出自己那一栏、那张卡（会被切掉，或盖住旁边一栏）。能横滑的一排、有意收成「…」的、只给读屏的不算。
 * iOS 27.0 的 Safari：按内容定宽的盒子里又有不折行的词又有行内块时，最小宽度会算大，字撑出去；iOS 26 和本机 WebKit 27.2 都看不出来，只有拿真机型才量得到（e2e/safari/）。
 */
exports.measure = () => {
  const out = [], seen = new Set(), walk = document.createTreeWalker(document.querySelector('.app') ?? document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement; if (!n.data.replace(/[\s\u200b\u2060]/g, '') || e.closest('.nm-dot') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (e.closest('thead, .sr') && [...(function* (x) { for (; x; x = x.parentElement) yield x; })(e)].some((x) => { const c = getComputedStyle(x), q = x.getBoundingClientRect(); return c.clipPath !== 'none' || q.width < 3 || q.height < 3; })) continue; // 只给读屏念的
    const r = document.createRange(); r.selectNodeContents(n);
    const rs = [...r.getClientRects()].filter((x) => x.width > 1 && x.height > 4); if (!rs.length) continue; const right = Math.max(...rs.map((x) => x.right)); // 只量右边：行首开括号有意往左收半格
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a); if (/auto|scroll/.test(c.overflowX) || c.textOverflow === 'ellipsis' || /absolute|fixed/.test(c.position) || a.closest('svg')) break;
      if (/^inline$|contents/.test(c.display)) continue;
      const q = a.getBoundingClientRect(); if (q.width < 3) break; // 只给读屏的
      const by = Math.round(right - q.right); if (by < 5) continue;
      const k = `${a.className?.baseVal ?? a.className}`; if (!seen.has(k)) { seen.add(k); out.push(`«${(e.closest('p, li, dd, td, a, button, summary, h1, h2, h3') ?? e).textContent.trim().slice(0, 24)}» 出 ${a.tagName.toLowerCase()}.${k.split(' ').slice(0, 2).join('.')} ${by}px`); } break;
    }
  }
  return out;
};
if (require.main === module) (async () => { // node e2e/box-out.cjs <网址>：本机先筛；W 屏宽、FS 字号
  const { webkit } = require('playwright'), { STATES, open } = require('./screens.cjs'); const b = await webkit.launch(); let bad = 0;
  await Promise.all(Array.from({ length: +(process.env.JOBS || 3) }, async (_, j, n = +(process.env.JOBS || 3)) => { for (let i = j; i < STATES.length; i += n) { const { page, ctx } = await open(b, process.argv[2], STATES[i], { width: +(process.env.W || 402), height: 874, fs: process.env.FS }); const r = await page.evaluate(exports.measure); bad += r.length; for (const x of r) console.log(`[${STATES[i].name}] ${x}`); await ctx.close(); } }));
  await b.close(); console.log(bad ? `有 ${bad} 处` : '没有字伸出去'); process.exit(bad ? 1 : 0);
})();
