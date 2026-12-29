/** 字和底色够不够分得开（浅色、深色各走一遍）：小字至少 4.5，大字至少 3。用法：node e2e/contrast.cjs <会员版地址> [页名] */
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs'); const base = process.argv[2], only = process.argv[3];
(async () => { const b = await webkit.launch(); const bad = new Map();
  for (const dark of [false, true]) for (const st of STATES.filter((s) => !only || s.name.includes(only))) {
    let got; for (let k = 0; k < 3 && !got; k++) got = await open(b, base, st, { dark, colorScheme: dark ? 'dark' : 'light' }).catch(() => null); if (!got) { console.log('打不开 ' + st.name); continue; }
    const { page, ctx } = got; await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' }); await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' }).catch(() => {}); await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; }); await page.waitForTimeout(150);
    for (const x of await page.evaluate(() => {
      const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; };
      const over = (a, z) => [0, 1, 2].map((i) => a[i] * a[3] + z[i] * (1 - a[3])).concat(1);
      const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) { const t = n.data.trim(); const e = n.parentElement; if (!t || !e || !e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue; const cs = getComputedStyle(e); if (cs.color === 'rgba(0, 0, 0, 0)' || e.closest('[aria-hidden=true], svg, :disabled, [aria-disabled=true], .alm-cell.is-sel' /* 选中的格子底色画在 ::before 上，另看照片 */)) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        const layers = []; let img = false, op = 1; for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); op *= +c.opacity; const g = rgb(c.backgroundColor); if (c.backgroundImage !== 'none' && !(g && g[3] === 1)) { img = true; break; } if (g && g[3] > 0) { layers.push(g); if (g[3] === 1) break; } } if (img) continue;
        let bg = [255, 255, 255, 1]; for (const l of layers.reverse()) bg = over(l, bg); const fg0 = rgb(cs.color); if (!fg0) continue; const fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * op], bg); const a = lum(fg), z = lum(bg); const ratio = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
        const size = parseFloat(cs.fontSize), big = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700); if (ratio < (big ? 3 : 4.5)) out.push({ r: ratio.toFixed(2), s: size, k: (e.closest('[class]')?.className || e.tagName).toString().slice(0, 40), t: t.slice(0, 12), c: cs.color, b: bg.slice(0, 3).map(Math.round).join() }); }
      return out; })) { const id = `${dark ? '深' : '浅'} ${x.r} ${x.k} ${x.s}px 字${x.c} 底${x.b}`; if (!bad.has(id)) bad.set(id, `${st.name}「${x.t}」`); }
    await ctx.close(); }
  await b.close(); for (const [k, v] of [...bad].sort((a, z) => parseFloat(a[0].slice(2)) - parseFloat(z[0].slice(2)))) console.log(k, v); console.log(bad.size ? `${bad.size} 种不够清楚` : '都够清楚'); process.exit(bad.size ? 1 : 0); })();
