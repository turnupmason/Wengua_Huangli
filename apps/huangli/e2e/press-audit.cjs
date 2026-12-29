/**
 * 按压自查（2026-12-23）：每页每一种能点的东西，按住时看得出变化没有，手指点不点得准。
 *   1. 强制 :active，前后各截一次，像素没变的列「按下没反应」；
 *   2. 不在一句话里的按钮、链接，高或宽不到 40px 的列「太小」。
 *   node e2e/press-audit.cjs http://127.0.0.1:5961/huangli/app
 * 环境变量：ONLY（只跑名字含此字串的页）、W（默认 402）、OUT（截图目录，留下没反应的那几处）、RESULTS=1（连 e2e/results/ 里每个功能「出了结果」的那一屏也量：分享、复制、存下这些按钮只在结果页上有）。有问题退出码 1。需要 Playwright（Chromium）。
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { STATES, open } = require('./screens.cjs');
const BASE = process.argv[2]; if (!BASE) throw new Error('用法：node e2e/press-audit.cjs <网址>');
const W = +(process.env.W || 402);

(async () => {
  const browser = await chromium.launch();
  const seen = new Map(); let n = 0;
  const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
  for (const st of [...STATES, ...(R ? R.cases : [])].filter((s) => !process.env.ONLY || s.name.includes(process.env.ONLY))) {
    const { page, ctx } = await open(browser, BASE, st.run ? { name: st.name, hash: st.hash, ls: R.J(st.ls), at: st.at ?? '2026-12-24T10:05' } : st, { width: W });
    if (st.run) await st.run(page, R).then(() => R.settle(page)).catch((e) => console.log(`走不到结果 [${st.name}] ${String(e.message).split('\n')[0]}`));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const list = await page.evaluate(() => {
      const shown = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return el.checkVisibility() && r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && !el.closest('[hidden],[aria-hidden=true],[inert]'); };
      const sig = (el) => { const out = []; for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) out.push(e.tagName.toLowerCase() + [...e.classList].map((c) => '.' + c).join('')); return out.reverse().join(' > '); };
      const got = new Set(), out = [];
      let i = 0;
      for (const el of document.querySelectorAll('button:not(:disabled), a[href], summary, select, [role=button], label:has(input[type=checkbox], input[type=radio])')) {
        if (!shown(el) || el.className === 'app-skip') continue;
        const k = sig(el) + (el.getAttribute('aria-pressed') ?? '') + (el.getAttribute('aria-current') ?? '');
        if (got.has(k)) continue; got.add(k);
        el.dataset.pa = String(i);
        const r = el.getBoundingClientRect(), p = el.parentElement;
        const inline = getComputedStyle(el).display.startsWith('inline') && [...(p.matches('.alm-nw') ? p.parentElement : p).childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 1); // 链接和后面的句号被 tidy 包成一块不拆的，看外面那句话
        // 一行里只有它、可点的地方靠伪元素撑大的，按点得到的范围算
        const cy = r.top + scrollY, grow = [-1, 1].map((d) => { let g = 0; for (let s = 1; s <= 16; s++) { window.scrollTo(0, cy - 300); const b = el.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, d < 0 ? b.top - s : b.bottom + s); if (h && (h === el || el.contains(h))) g = s; else break; } return g; });
        const wide = [-1, 1].map((d) => { let g = 0; for (let s = 1; s <= 16; s++) { const b = el.getBoundingClientRect(); const h = document.elementFromPoint(d < 0 ? b.left - s : b.right + s, b.top + b.height / 2); if (h && (h === el || el.contains(h))) g = s; else break; } return g; }); // 横着也一样：窄的小圆钮靠伪元素撑宽
        out.push({ i: i++, k, w: Math.round(r.width + wide[0] + wide[1]), h: Math.round(r.height + grow[0] + grow[1]), inline, t: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) });
      }
      window.scrollTo(0, 0);
      return out;
    });
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    for (const it of list) {
      const key = it.k;
      if (seen.has(key)) continue;
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-pa="${it.i}"]` }).catch(() => ({}));
      if (!nodeId) continue;
      const box = await page.evaluate((i) => { const el = document.querySelector(`[data-pa="${i}"]`); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); const x = Math.max(0, r.left - 3), y = Math.max(0, r.top - 3); return { x, y, width: Math.min(innerWidth, r.right + 3) - x, height: Math.min(innerHeight, r.bottom + 3) - y }; }, it.i);
      if (box.width < 2 || box.height < 2) continue;
      const shot = () => page.screenshot({ clip: box, animations: 'disabled' }).catch(() => null);
      const a = await shot(); if (!a) continue;
      const force = (c) => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: c }).then(() => true, () => false); // 页面重画过、这个节点没了的跳过
      if (!await force(['active'])) continue;
      await page.waitForTimeout(30);
      const b = await shot();
      await force([]);
      if (!b) continue;
      const diff = await page.evaluate(async ([x, y]) => {
        const px = async (s) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
        const [p, q] = [await px(x), await px(y)]; let d = 0, m = 0;
        for (let i = 0; i < p.length; i += 4) { const e = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (e > 5) d++; m = Math.max(m, e); }
        return [d / (p.length / 4), m];
      }, [a.toString('base64'), b.toString('base64')]).catch(() => [0, 0]);
      // 宜、忌那一列词条一行一个、行距 26：加到 40 首屏就装不下四样东西，按 WCAG 2.5.8 的 24 算（超大字时各 44）
      // 典籍表格里密排的干支日（a.dj-gzday）同一条下限：给人读的表，不为它放宽行距（D-0047 第 107 条）
      const least = /leaf-yi-a|dj-gzday/.test(it.k) ? 24 : 40, dead = diff[0] < 0.08, small = !it.inline && (it.h < least || it.w < least);
      seen.set(key, { ...it, page: st.name, dead, small, diff });
      if (dead && process.env.OUT) { fs.mkdirSync(process.env.OUT, { recursive: true }); fs.writeFileSync(path.join(process.env.OUT, `${n++}.png`), b); }
    }
    await ctx.close();
  }
  await browser.close();
  const all = [...seen.values()], dead = all.filter((x) => x.dead), small = all.filter((x) => x.small);
  console.log(`能点的 ${all.length} 种；按下没反应 ${dead.length} 种；太小 ${small.length} 种`);
  for (const x of dead) console.log(`没反应 [${x.page}] ${x.t} ｜ ${x.k}`);
  for (const x of small) console.log(`太小 ${x.w}×${x.h} [${x.page}] ${x.t} ｜ ${x.k}`);
  process.exit(dead.length || small.length ? 1 : 0);
})();
