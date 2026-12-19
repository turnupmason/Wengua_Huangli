// 按事看吉日专题页自查：node e2e/zeri-scan.cjs <网址>/huangli（开发服务器可用 http://127.0.0.1:5180/huangli）。全部专题页 × 320/375/1280 宽 × 简繁，查横向溢出、段尾单字、标题副行拆行、防拆行包装改了样式，应为 0。
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2];
  const b = await chromium.launch();
  const ids = await (await fetch(base + '/zeri/sitemap.xml')).text().then((x) => [...x.matchAll(/<loc>https:\/\/wengualabs\.com\/huangli(\/zeri\/[^<]*)<\/loc>/g)].map((m) => m[1]));
  let bad = 0;
  for (const w of [320, 375, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } });
    for (const id of ids) for (const q of ['', '?lang=zh-Hant']) {
      await p.goto(base + id + q);
      const r = await p.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('横向溢出');
        // 防拆行的 .nw 只管不拆行：颜色、字号、粗细、显示方式都要和外层一样（曾因 h1 span{display:block} 把标题拆成两截、目录名字半白半灰）
        for (const el of document.querySelectorAll('main span.nw')) {
          const a = getComputedStyle(el), b = getComputedStyle(el.parentElement);
          for (const k of ['color', 'fontSize', 'fontWeight', 'fontFamily']) if (a[k] !== b[k]) out.push(`.nw 的 ${k} 与外层不同：${el.textContent}`);
          if (a.display !== 'inline') out.push(`.nw 不是行内：${el.textContent}`);
        }
        const sub = document.querySelector('h1 .sub');
        if (sub && innerWidth >= 375) { const rg = document.createRange(); rg.selectNodeContents(sub); if (new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size > 1) out.push('标题副行拆成两行'); }
        for (const el of document.querySelectorAll('main p, main li, main h1, main h2')) {
          const rg = document.createRange(); rg.selectNodeContents(el);
          const rects = [...rg.getClientRects()].filter((x) => x.width > 0);
          if (!rects.length) continue;
          const tops = [...new Set(rects.map((x) => Math.round(x.top + x.height / 2)))].sort((a, b) => a - b);
          if (tops.length < 2) continue;
          // 末行文字：用逐字 range
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = ''; let n;
          // 按竖向中线认行：「平」等印章比日期低一两像素，按 top 比会误报（线上字体下 41 处）
          const lineMid = Math.max(...rects.map((x) => (x.top + x.bottom) / 2));
          while ((n = walker.nextNode())) for (let i = 0; i < n.data.length; i++) { const c = document.createRange(); c.setStart(n, i); c.setEnd(n, i + 1); const cr = c.getBoundingClientRect(); if (cr.width && Math.abs((cr.top + cr.bottom) / 2 - lineMid) < 10) last += n.data[i]; }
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
  if (bad || ids.length === 0) process.exitCode = 1;
})();
