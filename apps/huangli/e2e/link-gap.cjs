/** 两个能点的挨得太近（同一行，横着不到 8px、没有别的字隔着）：手指分不清点了哪个。用法：node e2e/link-gap.cjs <地址> [页名含] */
const { chromium } = require('playwright');
const { STATES, open } = require('./screens.cjs');
(async () => {
  const [base = 'http://127.0.0.1:5983/huangli/app', only = ''] = process.argv.slice(2);
  const b = await chromium.launch(); let bad = 0, i = 0; const list = STATES.filter((s) => s.name.includes(only));
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < list.length) {
      const st = list[i++]; const { page, ctx } = await open(b, base, st);
      const r = await page.evaluate(() => {
        const out = [], els = [...document.querySelectorAll('main a[href], main button, main summary')].filter((e) => e.offsetParent);
        for (let k = 1; k < els.length; k++) {
          const [a, c] = [els[k - 1], els[k]]; if (a.contains(c) || c.contains(a)) continue;
          const rects = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((x) => x.width); }, ra = rects(a).pop(), rc = rects(c)[0]; if (!ra || !rc) continue;
          const row = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top) > Math.min(ra.height, rc.height) * 0.5, gap = rc.left - ra.right;
          // 只看字样的链接（带「›」、有下划线或行内的）；一格格、一颗颗的自有边界，挨近些也分得清
          const word = (e) => /›\s*$/.test(e.textContent) || getComputedStyle(e).display === 'inline'; if ((!word(a) && !word(c)) || /》$/.test(a.textContent) /* 《甲》《乙》书名号本身就隔开了 */) continue;
          const plain = (e) => { const s = getComputedStyle(e); return s.borderTopWidth === '0px' && /rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor); };
          if (row && gap > -2 && gap < 8 && plain(a) && plain(c)) { const g = document.createRange(); g.setStartAfter(a); g.setEndBefore(c); if (!g.toString().trim()) out.push(`${Math.round(gap)}px 「${a.textContent.trim().slice(-10)}」「${c.textContent.trim().slice(0, 10)}」`); }
        }
        return out;
      });
      bad += r.length; if (r.length) console.log(st.name, r.join('；')); await ctx.close();
    }
  }));
  await b.close(); console.log(bad ? `有 ${bad} 处` : `${list.length} 屏都没有`); process.exit(bad ? 1 : 0);
})();
