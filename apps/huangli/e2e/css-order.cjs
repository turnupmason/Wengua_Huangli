// 后下的样式串门没有：每一屏先记下所有元素的样子，再把全站的样式文件都装进来（等于逛过别的页再回来），样子变了的列出来。
// 2026-12-25：典籍书页的原句被推算结果页的 .dj-yuan 画上一条竖线。
// node e2e/css-order.cjs <开发服务器地址> [页名含,…]　RESULTS=1 连结果页；W 宽（默认 402）；JOBS（默认 4）。有就列出来，退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const [,, BASE, names = 'all'] = process.argv; const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : /\.css$/.test(f.name) ? [`${d}/${f.name}`] : []));
const files = walk('src').length ? walk('src') : [];
const look = () => [...document.querySelectorAll('.app, .app *')].filter((e) => e.checkVisibility()).map((e) => { const g = getComputedStyle(e); return [e, [...['font', 'color', 'backgroundColor', 'padding', 'margin', 'border', 'borderRadius', 'boxShadow', 'display', 'position', 'width', 'height', 'textAlign', 'whiteSpace', 'letterSpacing', 'gap', 'opacity', 'textDecorationLine', 'gridTemplateColumns', 'order'].map((k) => `${k}: ${g[k]}`)]]; });
(async () => {
  const b = await webkit.launch(), bad = {}, queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n))), n = queue.length;
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { for (let st; (st = queue.shift());) {
    const o = await open(b, BASE, st, { width: +(process.env.W || 402) }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; }
    if (st.run) await st.run(o.page, R).then(() => R.settle(o.page)).catch(() => {});
    const out = await o.page.evaluate(async ([src, css]) => {
      const f = eval(`(${src})`), stop = document.createElement('style'); stop.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.append(stop);
      const was = f(); await Promise.all(css.map((x) => import(`/${x}`))); document.head.append(stop); await new Promise((r) => setTimeout(r, 300));
      const now = new Map(f()), res = [];
      for (const [e, a] of was) { const c = now.get(e); if (!e.isConnected || !c) continue; const d = a.map((x, i) => (x === c[i] ? '' : `${x} → ${c[i].split(': ')[1]}`)).filter((x) => x && !/^(width|height|gridTemplateColumns)/.test(x)); if (d.length) res.push(`${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').slice(0, 2).join('.')} < ${String(e.parentElement.className).split(' ')[0]}　${d.slice(0, 3).join('；')}`); }
      return [...new Set(res)];
    }, [look.toString(), files]).catch((e) => [String(e.message).split('\n')[0]]);
    for (const x of out) (bad[x] ??= []).push(st.name); await o.ctx.close(); } }));
  await b.close(); const k = Object.entries(bad); console.log(k.length ? `${n} 屏里变了样的 ${k.length} 种\n${k.sort((a, c) => c[1].length - a[1].length).map(([x, p]) => `${x}　${p.slice(0, 3).join('、')}${p.length > 3 ? ` …共 ${p.length} 屏` : ''}`).join('\n')}` : `${n} 屏，别的页的样式装进来都不变样`); process.exit(k.length ? 1 : 0);
})();
