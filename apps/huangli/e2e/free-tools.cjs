// 免费身份把每个推算真填、真点一遍：出结果、不崩、退出再进还在。node e2e/free-tools.cjs http://127.0.0.1:6031/ [只跑哪几个]
// 第十一轮 r23-1：小儿关煞免费版一点就「这一页没打开」（少一对括号，只在「我家」没填孩子、免费版出结果时坏），会员版和单元测试都碰不到。
const { webkit } = require('playwright');
const base = process.argv[2], only = process.argv[3]?.split(',');
(async () => {
  const b = await webkit.launch(); const bad = [];
  const p0 = await b.newPage({ viewport: { width: 402, height: 800 } });
  await p0.goto(base + '#/tuisuan'); await p0.locator('a[href*="#/tuisuan/"]').first().waitFor();
  let ids = [...new Set(await p0.locator('a[href*="#/tuisuan/"]').evaluateAll((l) => l.map((a) => a.getAttribute('href').match(/#\/tuisuan\/(\w+)/)?.[1]).filter(Boolean)))];
  await p0.close(); if (only) ids = ids.filter((x) => only.includes(x));
  for (const id of ids) {
    const c = await b.newContext({ viewport: { width: 402, height: 800 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' }); const p = await c.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && /Error/.test(m.text()) && errs.push(m.text().slice(0, 160)));
    let say = '';
    try {
      await p.goto(base + '#/tuisuan/' + id); await p.waitForTimeout(2500);
      const fill = () => p.evaluate(() => {
        const set = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        const vis = (e) => e.offsetWidth && !e.disabled; let n = 0;
        for (const f of document.querySelectorAll('.dj-tool form')) {
          f.querySelectorAll('input[type=date]').forEach((e) => { if (vis(e) && !e.value) set(e, [e.min, '1995-03-08'].sort().at(-1) > (e.max || '9') ? e.max : /生日|出生/.test(e.closest('label')?.textContent ?? '') ? ['1995-03-08', '1993-07-12'][n++ % 2] : '2027-01-16'); });
          f.querySelectorAll('select').forEach((e) => { if (vis(e) && !e.value) { const o = [...e.options].find((x) => x.value); if (o) set(e, o.value); } });
          f.querySelectorAll('textarea,input:not([type]),input[type=text],input[type=search]').forEach((e) => { if (vis(e) && !e.value) set(e, /姓/.test(e.closest('label')?.textContent ?? '') ? '林' : /名/.test(e.closest('label')?.textContent ?? '') ? '子涵' : '被蛇追'); });
          const groups = new Set(); f.querySelectorAll('input[type=radio]').forEach((e) => { if (!groups.has(e.name) && ![...f.querySelectorAll(`input[name="${e.name}"]`)].some((x) => x.checked)) e.click(); groups.add(e.name); });
          f.querySelectorAll('[role=radiogroup],[role=group],.app-seg').forEach((g) => { if (!g.querySelector('[aria-pressed=true],[aria-checked=true],input')) g.querySelector('button')?.click(); });
        }
      });
      for (let i = 0; i < 3; i++) {
        await fill(); await p.waitForTimeout(300);
        const go = p.locator('.dj-tool form button[type=submit]').first();
        if (await go.isVisible() && await go.isEnabled()) await go.click(); else break; // 点了「观音」这类一点就出结果的，表单已收起
        await p.waitForTimeout(1500);
        if ((await p.locator('.dj-tool').last().innerText().catch(() => '')).trim().length > 20) break;
      }
      const shown = async () => ({ broke: (await p.getByText('这一页没打开').count()) > 0, len: (await p.locator('.dj-tool').last().innerText().catch(() => '')).trim().length, warn: (await p.locator('[role=alert]').allInnerTexts()).join('／').slice(0, 80) });
      const a = await shown(); await p.goto(base + '#/today'); await p.waitForTimeout(700); await p.goto(base + '#/tuisuan/' + id); await p.waitForTimeout(2000); const z = await shown();
      say = JSON.stringify([a, z]); if (a.broke || z.broke || errs.length || a.len < 20) bad.push(id);
    } catch (e) { say = String(e).slice(0, 160); bad.push(id); }
    console.log(bad.includes(id) ? '✗' : '✓', id, say, errs.slice(0, 2).join(' | ')); await c.close();
  }
  await b.close(); console.log(bad.length ? '有问题：' + bad.join('、') : `${ids.length} 项免费版都能出结果`); process.exitCode = bad.length ? 1 : 0;
})();
