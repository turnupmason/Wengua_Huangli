// 箭头「›」底下不许有下划线：下划线会从上一层传进弹性盒的格子里（inline-flex 的 a、button），箭头底下多出一小截。
// node e2e/go-line.cjs <地址> [页名含,…]　RESULTS=1 连结果页一起查；JOBS 同时开几页（默认 4）；W（宽，默认 402）、FS（字号）。有就列出来，退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all'] = process.argv; const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
const measure = () => { const out = [];
  for (const g of document.querySelectorAll('.app .go')) { if (!g.checkVisibility()) continue;
    for (let e = g; e && !e.matches('.app'); e = e.parentElement) { const c = getComputedStyle(e); if (/underline/.test(c.textDecorationLine)) { out.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}「${(g.closest('a, button, summary') ?? g.parentElement).innerText.replace(/\s+/g, ' ').slice(-18)}」`); break; }
      if (/^inline-|^(ruby|table)/.test(c.display) || /absolute|fixed/.test(c.position) || c.float !== 'none') break; } }
  return [...new Set(out)]; };
module.exports = { measure };
if (require.main === module) (async () => { const b = await webkit.launch(), all = {};
  const queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n)));
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { for (let st; (st = queue.shift());) { const o = await open(b, BASE, st, { width: +(process.env.W || 402), fs: process.env.FS }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; }
    if (st.run) await st.run(o.page, R).then(() => R.settle(o.page)).catch(() => {}); for (const x of await o.page.evaluate(measure).catch(() => [])) (all[x] ??= []).push(st.name); await o.ctx.close(); } }));
  await b.close(); const k = Object.entries(all); console.log(k.length ? `箭头底下有线 ${k.length} 种\n${k.map(([x, p]) => `${x}　${p.slice(0, 4).join('、')}${p.length > 4 ? ` …共 ${p.length} 页` : ''}`).join('\n')}` : '箭头底下都没有线'); process.exit(k.length ? 1 : 0); })();
