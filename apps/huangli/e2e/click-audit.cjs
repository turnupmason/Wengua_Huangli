/**
 * 点按自查（2026-12-23）：真的点一下每页每一种能点的东西，看屏幕上（不用滚动就看得见的地方）有没有回应。
 *   没回应：点完 1.2 秒，画面一个像素没变（也没弹窗、没换页、没下载）；
 *   慢：0.2 秒内没变，过后才变（该有「正在…」却没有）；
 *   跳：点完整页滚走了一大截，手指下面换成了别的东西。
 *   node e2e/click-audit.cjs http://127.0.0.1:5961/huangli/app
 * 环境变量：ONLY（只跑名字含此字串的页）、N（同时开几页，默认 4）、OUT（留下没回应、慢的那几处前后截图）。有问题退出码 1。需要 Playwright（Chromium）。
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { STATES, open } = require('./screens.cjs');
const BASE = process.argv[2]; if (!BASE) throw new Error('用法：node e2e/click-audit.cjs <网址>');

const LIST = () => {
  const shown = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return el.checkVisibility() && r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden],[aria-hidden=true],[inert]'); };
  const sig = (el) => { const out = []; for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) out.push(e.tagName.toLowerCase() + [...e.classList].map((c) => '.' + c).join('')); return out.reverse().join(' > '); };
  const got = new Set(), out = [];
  for (const el of document.querySelectorAll('.app-main button:not(:disabled), .app-main a[href], .app-main summary, .app-head button, .app-head a, .app-foot a, .app-main input[type=checkbox], .app-main input[type=radio]')) {
    if (!shown(el)) continue;
    const href = el.getAttribute('href') || ''; if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    const k = sig(el) + (el.getAttribute('aria-pressed') ?? '') + (el.closest('.alm-grid,.alm-cell') ? '' : '|' + t.replace(/\d+/g, 'N').slice(0, 8));
    if (got.has(k)) continue; got.add(k);
    out.push({ k, t, i: [...document.querySelectorAll('button, a[href], summary, input')].indexOf(el) });
  }
  return out;
};

(async () => {
  const browser = await chromium.launch(), rows = [], seen = new Set(), jobs = [];
  for (const st of STATES.filter((s) => !process.env.ONLY || s.name.includes(process.env.ONLY))) {
    const { page, ctx } = await open(browser, BASE, st);
    for (const it of await page.evaluate(LIST)) if (!seen.has(it.k)) { seen.add(it.k); jobs.push([st, it]); }
    await ctx.close();
  }
  console.log(`要点 ${jobs.length} 处`);
  const diff = (page, a, b) => page.evaluate(async ([x, y]) => {
    const px = async (s) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
    const [p, q] = [await px(x), await px(y)]; let d = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 8) d++; return d;
  }, [a.toString('base64'), b.toString('base64')]);
  await Promise.all(Array.from({ length: +(process.env.N || 4) }, async () => {
    for (let job; (job = jobs.shift());) {
      const [st, it] = job;
      try {
        const { page, ctx } = await open(browser, BASE, st);
        const side = []; page.on('download', () => side.push('下载')); page.on('popup', () => side.push('新窗口')); page.on('dialog', (d) => { side.push('系统弹窗'); d.dismiss().catch(() => {}); });
        const at = await page.evaluate((i) => { const el = document.querySelectorAll('button, a[href], summary, input')[i]; if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getClientRects()[0] || el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: scrollY, u: location.href, L: JSON.stringify(localStorage), t: document.body.innerText }; }, it.i);
        if (!at) { await ctx.close(); continue; }
        await page.waitForTimeout(120);
        const a = await page.screenshot();
        await page.mouse.click(at.x, at.y); await page.mouse.move(1, 1);
        await page.waitForTimeout(90); const b = await page.screenshot();
        await page.waitForTimeout(1000); const c = await page.screenshot();
        const now = await page.evaluate(() => ({ s: scrollY, u: location.href, L: JSON.stringify(localStorage), t: document.body.innerText }));
        const [d1, d2] = [await diff(page, a, b), await diff(page, a, c)];
        const kind = d2 < 30 && !side.length ? (now.t !== at.t ? '回应在屏幕外' : now.L !== at.L ? '存了没说' : '没回应') : d1 < 30 && !side.length ? '慢' : now.u === at.u && Math.abs(now.s - at.s) > 600 ? '跳' : '';
        rows.push({ st: st.name, ...it, kind });
        if (kind) { console.log(`${kind} [${st.name}] ${it.t} ｜ ${it.k}${kind === '跳' ? ` ${Math.round(now.s - at.s)}px` : ''}`); if (process.env.OUT) { fs.mkdirSync(process.env.OUT, { recursive: true }); const n = `${kind}-${rows.length}`; fs.writeFileSync(path.join(process.env.OUT, `${n}-前.png`), a); fs.writeFileSync(path.join(process.env.OUT, `${n}-后.png`), c); } }
        await ctx.close();
      } catch (e) { console.log(`跑不成 [${st.name}] ${it.t} ｜ ${String(e.message).slice(0, 90)}`); }
    }
  }));
  await browser.close();
  const bad = rows.filter((r) => r.kind);
  console.log(`点了 ${rows.length} 处；${['没回应', '存了没说', '回应在屏幕外', '慢', '跳'].map((k) => `${k} ${bad.filter((r) => r.kind === k).length}`).join('；')}`);
  process.exit(bad.length ? 1 : 0);
})();
