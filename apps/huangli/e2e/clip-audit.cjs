// 裁切自查（2026-12-14）：各页按几种宽度展开全部 <details>，找「被外框裁掉一截」的按钮、链接和字
// （超出带 overflow 裁切的祖先，或超出屏幕左右）。起因：桌面今日页「展开全部 31 项」左移 44px 被卡片切成「开全部 31 项」。
// 用法（apps/huangli 下，开发服务器开着）：node e2e/clip-audit.cjs http://127.0.0.1:5180   需 Playwright
// 可选：WIDTHS=390,320  FS=标准,大,特大,超大（字号档）  SCHEME=light,dark
const { chromium } = require('playwright');
const B = process.argv[2] || 'http://127.0.0.1:5180';
const PAGES = ['#/today?d=2026-12-24', '#/today?d=2027-01-05', '#/pick?e=banjia&m=2026-12&d=2026-12-24', '#/pick?e=jiaqu', '#/pick?e=pochou&m=2027-03&d=2027-03-10' /* 最长的事项名，超大字号下曾把「更换事项」挤出屏幕 */, '#/tuisuan', '#/pro', '#/dianji'];
const WIDTHS = (process.env.WIDTHS || '1280,1024,768,390,320').split(',').map(Number);
const FSS = (process.env.FS || '标准').split(',');
const SCHEMES = (process.env.SCHEME || 'light').split(',');
const JIA = { birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' };
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const fs of FSS) for (const scheme of SCHEMES) for (const w of WIDTHS) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', colorScheme: scheme });
    await ctx.addInitScript(([j, f]) => { try { localStorage.setItem('huangli.jia.v1', JSON.stringify(j)); localStorage.setItem('huangli.fs', f); } catch {} }, [JIA, fs]);
    for (const pg of PAGES) {
      const p = await ctx.newPage();
      await p.goto(`${B}/${pg}`); await p.waitForTimeout(2500);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await p.waitForTimeout(500);
      const hits = await p.evaluate(() => {
        const out = [];
        const sw = document.documentElement.scrollWidth; if (sw > innerWidth + 1) out.push([sw - innerWidth, 'html', '整页能横向滚动']);
        const clipper = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display !== 'contents' && /(hidden|clip|auto|scroll)/.test(s.overflowX)) return e; /* display: contents 没有盒子，不裁切 */ } return null; };
        for (const el of document.querySelectorAll('button, a[href], summary, h1, h2, h3, p, li, b, small, span')) {
          const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
          const s = getComputedStyle(el); if (s.visibility === 'hidden' || el.closest('[hidden],[aria-hidden=true],.sr')) continue;
          if (s.position === 'absolute' && r.width <= 2) continue;
          const c = clipper(el);
          // 横向滚动的容器（假日胶囊、书架那一排）里超出是设计如此
          if (c && /(auto|scroll)/.test(getComputedStyle(c).overflowX)) continue;
          const cr = c ? c.getBoundingClientRect() : { left: 0, right: innerWidth };
          const over = Math.max(cr.left - r.left, r.right - cr.right, -r.left, r.right - innerWidth);
          if (over > 1.5) out.push([Math.round(over), el.tagName.toLowerCase() + '.' + [...el.classList].join('.'), (el.textContent || '').trim().slice(0, 24)]);
        }
        // 溢出：不换行的字超出所在的格子、按钮或带框的块（没有裁切，会压到旁边，如时辰盘「前一天23–01」压住丑时）
        const boxOf = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/^(LI|BUTTON|A|TD|TH)$/.test(e.tagName) || parseFloat(s.borderLeftWidth) > 0 || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.display !== 'inline')) return e; } return null; };
        for (const el of document.querySelectorAll('span, b, em, small, i, strong')) {
          const s = getComputedStyle(el); if (s.whiteSpace !== 'nowrap' || el.closest('.sr,[hidden],[aria-hidden=true]')) continue;
          const r = el.getBoundingClientRect(); if (r.width < 2) continue;
          const bx = boxOf(el); if (!bx) continue; const c = clipper(el); if (c && /(auto|scroll)/.test(getComputedStyle(c).overflowX)) continue;
          const br = bx.getBoundingClientRect(); const over = Math.max(br.left - r.left, r.right - br.right);
          if (over > 1.5) out.push([Math.round(over), '溢出 ' + el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + ' ⊂ ' + bx.tagName.toLowerCase() + '.' + [...bx.classList].join('.'), (el.textContent || '').trim().slice(0, 24)]);
        }
        // 只报最外层（父元素已报的不再报子元素）
        return out.filter((x, i, a) => a.findIndex((y) => y[2] === x[2]) === i).slice(0, 12);
      });
      if (hits.length) { bad += hits.length; console.log(fs, scheme, w, pg, JSON.stringify(hits)); }
      await p.close();
    }
    await ctx.close();
  }
  console.log(bad ? `共 ${bad} 处` : '没有被裁切的');
  await b.close();
})();
