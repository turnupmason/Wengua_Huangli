// 按事看吉日专题页自查：node e2e/zeri-scan.cjs <网址>/huangli（开发服务器可用 http://127.0.0.1:5180/huangli）。全部专题页 × 320/375 宽 × 简繁，查横向溢出与段尾单字，应为 0。
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2];
  const b = await chromium.launch();
  const ids = await (await fetch(base + '/zeri/sitemap.xml')).text().then((x) => [...x.matchAll(/<loc>https:\/\/wengualabs\.com\/huangli(\/zeri\/[^<]*)<\/loc>/g)].map((m) => m[1]));
  let bad = 0;
  for (const w of [320, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } });
    for (const id of ids) for (const q of ['', '?lang=zh-Hant']) {
      await p.goto(base + id + q);
      const r = await p.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('横向溢出');
        for (const el of document.querySelectorAll('main p, main li, main h1, main h2')) {
          const rg = document.createRange(); rg.selectNodeContents(el);
          const rects = [...rg.getClientRects()].filter((x) => x.width > 0);
          if (!rects.length) continue;
          const tops = [...new Set(rects.map((x) => Math.round(x.top + x.height / 2)))].sort((a, b) => a - b);
          if (tops.length < 2) continue;
          // 末行文字：用逐字 range
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = ''; let n;
          const lineTop = Math.max(...rects.map((x) => x.top));
          while ((n = walker.nextNode())) for (let i = 0; i < n.data.length; i++) { const c = document.createRange(); c.setStart(n, i); c.setEnd(n, i + 1); const cr = c.getBoundingClientRect(); if (cr.width && Math.abs(cr.top - lineTop) < 6) last += n.data[i]; }
          const core = last.replace(/[\s›。，、；：）」』》]/g, '');
          if ([...core].length === 1) out.push(`末行「${last.trim()}」：${el.textContent.trim().slice(0, 30)}`);
        }
        return out;
      });
      if (r.length) { bad += r.length; console.log(w, id + q, r.join(' | ')); }
    }
  }
  console.log('共', bad, '处，页数', ids.length);
  await b.close();
})();
