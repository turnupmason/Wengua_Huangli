// 开括号的位置（D-0046 第七节）：折到行首的顶到左边线；行中间、前面是字的，不许收得贴住前一个字；引号里六个字以内的词不拆在两行。
// 用法：node e2e/line-start.cjs <地址> [页名,…|all] [宽]　环境变量 FS=大|特大|超大、DARK=1 同 screens.cjs。有不合的退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all', W = '402'] = process.argv;
(async () => { const b = await webkit.launch(); const tot = { start: 0, flush: 0, mid: 0, bad: [], tight: [], split: [], lone: [] };
  for (const st of STATES.filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n)))) { const { page, ctx } = await open(b, BASE, st, { width: +W, fs: process.env.FS, dark: !!process.env.DARK });
    const r = await page.evaluate(() => { const out = { start: 0, flush: 0, mid: 0, bad: [], tight: [], split: [], lone: [] }; const OPEN = '（「『《〈【', PUNCT = /[\s，。、；：？！…—·（）「」『』《》〈〉【】,.;:?!()›‹]/;
      const w = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT); const rg = document.createRange(), r2 = document.createRange();
      for (let n; (n = w.nextNode());) { const t = n.nodeValue; const el = n.parentElement; if (!el || !el.checkVisibility() || el.closest('.sr, .alm-grid, [aria-hidden=true]')) continue;
        for (const q of t.matchAll(/「[^「」]{1,6}」/g)) { rg.setStart(n, q.index); rg.setEnd(n, q.index + 1); const a = rg.getBoundingClientRect(); rg.setStart(n, q.index + q[0].length - 1); rg.setEnd(n, q.index + q[0].length); const z = rg.getBoundingClientRect(); if (a.width && z.width && Math.abs(a.top - z.top) > parseFloat(getComputedStyle(el).fontSize) * 0.6) out.split.push(`${q[0]} ${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`); }
        for (let i = 0; i < t.length; i++) { if (!OPEN.includes(t[i])) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); const c = rg.getBoundingClientRect(); if (!c.width) continue;
          let blk = el; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement; const br = blk.getBoundingClientRect(), cs = getComputedStyle(blk); const left = br.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth); const fsz = parseFloat(getComputedStyle(el).fontSize);
          // 同一块里排在它前面、和它同一行的最后一个字
          let prev = null; const w2 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
          scan: for (let m; (m = w2.nextNode());) { if (!m.parentElement.checkVisibility()) continue; for (let j = 0; j < m.nodeValue.length; j++) { if (m === n && j === i) break scan; if (/\s/.test(m.nodeValue[j])) continue; r2.setStart(m, j); r2.setEnd(m, j + 1); const q = r2.getBoundingClientRect(); if (q.width && Math.abs(q.top - c.top) < fsz * 0.6 && q.left < c.left - 1) prev = { ch: m.nodeValue[j], right: q.right }; } }
          const where = `${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]} < ${el.className}`;
          if (prev) { out.mid++; if (!PUNCT.test(prev.ch) && c.left < prev.right - fsz * 0.25) out.tight.push(`${prev.ch}${t.slice(i, i + 6)} 叠${Math.round(prev.right - c.left)} ${where}`); continue; }
          out.start++; const dx = c.left - left; if (dx < -fsz * 0.3) out.flush++; else out.bad.push(`${t.slice(i, i + 8)} dx${Math.round(dx)} ${where}`); } }
      // 箭头「›」、方位小图跟在字后面：不能单独落到下一行行首（和它说的那个词分开）。右边单放一格的（弹性盒里的一项、绝对定位、浮动）不算
      for (const g of document.querySelectorAll('.app .go, .app svg.fang-mark')) { if (!g.checkVisibility() || g.closest('.sr') || /flex|grid/.test(getComputedStyle(g.parentElement).display) || getComputedStyle(g).position === 'absolute' || getComputedStyle(g).float !== 'none') continue;
        let c = g.getBoundingClientRect(); const tn = g.firstChild; if (tn && tn.nodeType === 3) { const k = tn.nodeValue.search(/\S/); if (k < 0) continue; rg.setStart(tn, k); rg.setEnd(tn, k + 1); c = rg.getBoundingClientRect(); } if (!c.width) continue;
        let blk = g.parentElement; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement; const fsz = parseFloat(getComputedStyle(g.parentElement).fontSize); let any = false, has = false; const w3 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
        for (let m; (m = w3.nextNode());) { if (g.contains(m) || (g.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING)) break; if (!m.parentElement.checkVisibility()) continue; for (let j = 0; j < m.nodeValue.length; j++) { if (/\s/.test(m.nodeValue[j])) continue; r2.setStart(m, j); r2.setEnd(m, j + 1); const q = r2.getBoundingClientRect(); if (!q.width) continue; any = true; if (Math.abs((q.top + q.bottom) / 2 - (c.top + c.bottom) / 2) < fsz * 0.7) has = true; } }
        if (any && !has) out.lone.push(`${(blk.innerText || '').replace(/\s+/g, ' ').slice(-12)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`); }
      return out; });
    for (const k of ['start', 'flush', 'mid']) tot[k] += r[k];
    for (const k of ['bad', 'tight', 'split', 'lone']) if (r[k].length) tot[k].push(`${st.name}: ${r[k].slice(0, 6).join(' | ')}${r[k].length > 6 ? ` …共${r[k].length}` : ''}`);
    await ctx.close(); }
  console.log(`行首开括号 ${tot.start} 个，顶到左边线 ${tot.flush} 个；行中间 ${tot.mid} 个`);
  if (tot.bad.length) console.log(`没顶到左边线：\n${tot.bad.join('\n')}`);
  if (tot.tight.length) console.log(`行中间贴住前一个字：\n${tot.tight.join('\n')}`);
  if (tot.split.length) console.log(`引号里的短词拆在两行：\n${tot.split.join('\n')}`);
  if (tot.lone.length) console.log(`箭头、小图单独落在行首：\n${tot.lone.join('\n')}`);
  await b.close(); process.exit(tot.bad.length || tot.tight.length || tot.split.length || tot.lone.length ? 1 : 0); })();
