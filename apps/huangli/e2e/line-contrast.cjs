/** 深色下能点、能填的，框线和底色够不够 3:1。用法：node e2e/line-contrast.cjs <会员版地址> [页名]（浅色加 LIGHT=1，只看不作数） */
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs'); const base = process.argv[2], only = process.argv[3], dark = !process.env.LIGHT;
(async () => { const b = await webkit.launch(), bad = new Map();
  for (const st of STATES.filter((s) => !only || s.name.includes(only))) {
    const got = await open(b, base, st, { dark, colorScheme: dark ? 'dark' : 'light' }).catch(() => null); if (!got) { console.log('打不开 ' + st.name); continue; }
    const { page, ctx } = got; await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
    for (const x of await page.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
      const rgb = (s) => { const v = (s.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number); if (/^color\(srgb/.test(s)) { v[0] *= 255; v[1] *= 255; v[2] *= 255; } return [v[0], v[1], v[2], v[3] ?? 1]; };
      const over = (a, z) => [0, 1, 2].map((i) => a[i] * a[3] + z[i] * (1 - a[3]));
      const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      const under = (e) => { const ls = []; for (let p = e; p; p = p.parentElement) { const g = rgb(getComputedStyle(p).backgroundColor); if (g[3]) ls.push(g); if (g[3] === 1) break; } return ls.reverse().reduce((z, a) => over(a, z), [255, 255, 255]); };
      return [...document.querySelectorAll('button, input:not([type=hidden]), select, textarea, a')].flatMap((e) => {
        const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (e.matches('.dj-tools a, .dj-books a, .alm-rank-row button, .week-go, .mine-acct') /* 整块的卡片：里面有字有箭头，框只是分块 */ || r.width < 30 || r.height < 30 || e.disabled || !e.checkVisibility() || !['Top', 'Right', 'Bottom', 'Left'].every((s) => parseFloat(c[`border${s}Width`]) && c[`border${s}Style`] !== 'none')) return [];
        if (!rgb(c.borderTopColor)[3]) return []; const bg = under(e.parentElement), own = under(e), ln = over(rgb(c.borderTopColor), own); const R = (a, z) => (Math.max(lum(a), lum(z)) + .05) / (Math.min(lum(a), lum(z)) + .05);
        const best = Math.max(R(ln, bg), R(own, bg)); return best < 2.95 ? [`${best.toFixed(2)} ${e.tagName.toLowerCase()} .${(e.className || e.closest('[class]')?.className || '').toString().slice(0, 50)}「${(e.textContent || '').trim().slice(0, 12)}」`] : []; }); })) if (!bad.has(x)) bad.set(x, st.name);
    await ctx.close(); }
  await b.close(); for (const [k, v] of [...bad].sort()) console.log(k, v); console.log(bad.size ? `${bad.size} 处框线太淡` : '框线都够清楚'); process.exit(bad.size && dark ? 1 : 0); })();
