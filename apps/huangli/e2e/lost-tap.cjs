/**
 * 填完一格直接点按钮，这一下不能落空（2026-12-24：填完时辰点「定稿」，输入框一失焦页面多一行字，按钮挪走，点在空白处）。
 * 用法：node e2e/lost-tap.cjs <会员版地址>。逐页在每个能打字的格子里打字，再点它后面最近的按钮：按下和真正点中的要是同一个。
 */
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs'); const base = process.argv[2], only = process.argv[3];
(async () => { const b = await webkit.launch(); let bad = 0, n = 0;
  for (const st of STATES.filter((s) => !only || s.name.includes(only))) {
    let got; for (let k = 0; k < 3 && !got; k++) got = await open(b, base, st, {}).catch(() => null); if (!got) { console.log('打不开 ' + st.name); bad++; continue; }
    const { page, ctx } = got;
    await page.evaluate(() => { for (const d of document.querySelectorAll('main details')) d.open = true; });
    const boxes = await page.evaluate(() => [...document.querySelectorAll('main input:not([type=checkbox], [type=radio], [type=file], [type=range], [type=hidden]), main textarea')].filter((e) => e.offsetParent && !e.disabled && !e.readOnly).map((e, i) => { e.dataset.lt = i; return { i, t: e.type, l: (e.getAttribute('aria-label') || e.placeholder || e.closest('label')?.innerText || '').replace(/\s/g, '').slice(0, 14) }; }));
    for (const x of boxes.slice(0, 12)) {
      const el = page.locator(`[data-lt="${x.i}"]`); if (!(await el.isVisible().catch(() => false))) continue;
      const v = x.t === 'date' ? '1996-08-14' : x.t === 'month' ? '2027-03' : x.t === 'number' ? '6' : x.t === 'time' ? '08:30' : /生日|日期|年月/.test(x.l) ? '1996-8-14' : /时辰/.test(x.l) ? '巳时' : '小雅';
      await el.fill(v, { timeout: 2500 }).catch(() => {}); await page.clock.runFor(300); await page.waitForTimeout(120);
      const hit = await page.evaluate((i) => { const e = document.querySelector(`[data-lt="${i}"]`); if (!e) return null; e.focus({ preventScroll: true });
        const bs = [...document.querySelectorAll('main button, main summary')].filter((z) => z.offsetParent && !z.disabled && e.compareDocumentPosition(z) & 4 && !/删|清空|退出/.test(z.innerText + (z.getAttribute('aria-label') || ''))); const z = bs[0]; if (!z) return null;
        z.scrollIntoView({ block: 'center' }); const r = z.getBoundingClientRect(); window.__hit = []; z.dataset.ltb = '1'; document.addEventListener('click', (ev) => window.__hit.push(!!ev.target.closest?.('[data-ltb]')), true); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: z.innerText.replace(/\s/g, '').slice(0, 14) }; }, x.i);
      if (!hit) continue; await page.touchscreen.tap(hit.x, hit.y); await page.clock.runFor(400); await page.waitForTimeout(150); n++;
      const ok = await page.evaluate(() => { const o = window.__hit; document.querySelectorAll('[data-ltb]').forEach((z) => delete z.dataset.ltb); return !o || o.includes(true) || !document.querySelector('main'); }).catch(() => true);
      if (!ok) { bad++; console.log(`落空：${st.name}「${x.l}」后面的「${hit.t}」`); }
      if ((await page.evaluate(() => location.hash)) !== st.hash && !(await el.isVisible().catch(() => false))) break;
    }
    await ctx.close();
  }
  await b.close(); console.log(bad ? `${bad} 处` : `点了 ${n} 处，都点中`); process.exit(bad ? 1 : 0); })();
