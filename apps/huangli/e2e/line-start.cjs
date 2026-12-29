// 开括号的位置（D-0046 第七节）：折到行首的顶到左边线；行中间、前面是字的，不许收得贴住前一个字；引号里六个字以内的词不拆在两行。
// 另查「排版说好不拆的词」有没有拆成两行（词表就用 src/ui/tidy.tsx 的 TOKEN）：拆了的，多半是那段字没过 tidy。
// 用法：node e2e/line-start.cjs <地址> [页名,…|all] [宽]　环境变量 FS=大|特大|超大、DARK=1 同 screens.cjs；JOBS=同时开几页（默认 5）；ENGINE=chromium 按安卓、电脑的 Chrome 查（排版规则各家同一套，两边结果该一样）；SHARD=1/2 只跑其中一份（两份同时跑）；RESULTS=1 连推算结果页一起查（原来只走没填的屏）。有不合的退出码 1。
const pw = require('playwright'), engine = pw[process.env.ENGINE || 'webkit']; const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all', W = '402'] = process.argv;
const SH = (process.env.SHARD || '1/1').split('/').map(Number);
const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
const TIDY = require('fs').readFileSync(require('path').join(__dirname, '../src/ui/tidy.tsx'), 'utf8'), TOKEN = [...TIDY.match(/const TOKEN = \/(.+)\/([a-z]+);/).slice(1, 3), TIDY.match(/SQ_OPEN = '(.+?)'/)[1], TIDY.match(/SQ_CLOSE = '(.+?)'/)[1]];
// 在页面里跑的那一段（e2e/safari/ 也拿它到真 Safari 里跑）
const measure = ([TOK, FLAGS, SQO, SQC]) => { const out = { start: 0, odd: 0, flush: 0, mid: 0, bad: [], tight: [], split: [], lone: [], end: [], cell: [], word: [], thin: [], orphan: [], loose: [], right: [] }; const OPEN = '（「『《〈【', PUNCT = /[\s，。、；：？！…—·（）「」『』《》〈〉【】,.;:?!()›‹]/;
      const w = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT); const rg = document.createRange(), r2 = document.createRange();
      /* iPhone 的 Safari 里，折行后一行的头一个字按「选中这个字」量，会带上（或只给）上一行末尾的位置（2026-12-25 五套 1300 多屏对过图：「一张单子的｜到「日课单」」的「到」量在上一行，「甲｜先生乙」报成「甲先｜生乙」）。取这个字最后一个有宽有高的框 */
      const box = (r) => { const q = [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0); if (q.length > 1) out.odd++; return q.pop() ?? r.getBoundingClientRect(); };
      for (let n; (n = w.nextNode());) { const t = n.nodeValue; const el = n.parentElement; if (!el || !el.checkVisibility() || el.closest('.sr, .alm-grid, [aria-hidden=true]')) continue;
        for (const q of t.matchAll(/「[^「」]{1,6}」|[子丑寅卯辰巳午未申酉戌亥]时(?!辰|候|间|刻)/g)) { /* 时辰名「未时」同样不许拆成「未｜时」 */ rg.setStart(n, q.index); rg.setEnd(n, q.index + 1); const a = box(rg); rg.setStart(n, q.index + q[0].length - 1); rg.setEnd(n, q.index + q[0].length); const z = box(rg), v = /vertical/.test(getComputedStyle(el).writingMode); /* 竖排的单子：换了栏（左右位置变了）才是拆开 */ if (a.width && z.width && Math.abs(v ? a.left - z.left : a.top - z.top) > parseFloat(getComputedStyle(el).fontSize) * 0.6) out.split.push(`${q[0]} ${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`); }
        for (let i = 0; i < t.length; i++) { if (!OPEN.includes(t[i])) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); let c = box(rg); if (!c.width) continue;
          if (t.length === 1 && el.matches('.pq-l')) { const own = [...el.getClientRects()].pop(); /* 括号自己占一个标签，量标签；取末一个：Chrome 里标签的头落在上一行行尾、字在下一行时，整个标签量出来是上一行 */ if (own?.width) c = own; }
          let blk = el; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement; const br = blk.getBoundingClientRect(), cs = getComputedStyle(blk); if (br.width <= 2 || br.height <= 2 || /vertical/.test(cs.writingMode) /* 竖排的单子：上下才是行 */) continue; /* 裁成 1×1 的读屏说明，眼睛看不到 */ const left = br.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth); const fsz = parseFloat(getComputedStyle(el).fontSize);
          // 同一块里排在它前面、和它同一行的最后一个字
          let prev = null, any = false; const w2 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
          scan: for (let m; (m = w2.nextNode());) { if (!m.parentElement.checkVisibility()) continue; for (let j = 0; j < m.nodeValue.length; j++) { if (m === n && j === i) break scan; if (/\s/.test(m.nodeValue[j])) continue; r2.setStart(m, j); r2.setEnd(m, j + 1); const q = box(r2); if (q.width) any = true; if (q.width && Math.abs(q.top - c.top) < fsz * 0.6 && q.left < c.left - 1) prev = { ch: m.nodeValue[j], right: q.right }; } }
          const where = `${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]} < ${el.className}`;
          // 开括号后面那个字落到了下一行：括号孤零零留在行尾
          { let m = n, j = i + 1, nx = null; const w4 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); w4.currentNode = n;
            for (;;) { if (j >= m.nodeValue.length) { m = w4.nextNode(); j = 0; if (!m) break; if (!m.parentElement.checkVisibility()) j = m.nodeValue.length; continue; } if (!/\s/.test(m.nodeValue[j])) { r2.setStart(m, j); r2.setEnd(m, j + 1); const q = box(r2); if (q.width) { nx = q; break; } } j++; }
            if (nx && nx.top - c.top > fsz * 0.6) out.end.push(`${t.slice(Math.max(0, i - 4), i + 1)}／${where}`); }
          if (prev) { out.mid++; if (!PUNCT.test(prev.ch) && c.left < prev.right - fsz * 0.25) out.tight.push(`${prev.ch}${t.slice(i, i + 6)} 叠${Math.round(prev.right - c.left)} ${where}`); continue; }
          if (/center|right|end/.test(cs.textAlign) || /center|end/.test(cs.justifyContent)) continue; /* 竖排的单子、居中或靠右的标题：没有「左边线」可顶 */ out.start++; const dx = c.left - left; /* 收了左半格的括号在行首只会在 -0.5 或 0 字宽处；离左边线大半个字以上，前面又有字，就是那个字被 Safari 量到上一行去了，括号其实在行中间 */ if (any && dx > fsz * 0.75 && el.matches('.pq-l')) { out.start--; out.mid++; out.odd++; continue; } const ink = dx + (c.width > fsz * 0.75 ? fsz / 2 : 0); /* 括号的墨迹从哪儿起 */ if (Math.abs(ink) < fsz * 0.2) out.flush++; else out.bad.push(`${t.slice(i, i + 8)} dx${Math.round(dx)} ${where}` + (window.__lsHtml ? ' ⟦' + blk.outerHTML.replace(/<span class="zw[^>]*><\/span>/g, '').slice(0, 240) + '⟧' : '')); } }
      // 箭头「›」、方位小图跟在字后面：不能单独落到下一行行首（和它说的那个词分开）。右边单放一格的（弹性盒里的一项、绝对定位、浮动）不算
      for (const g of document.querySelectorAll('.app .go, .app svg.fang-mark')) { if (!g.checkVisibility() || g.closest('.sr') || /flex|grid/.test(getComputedStyle(g.parentElement).display) || getComputedStyle(g).position === 'absolute' || getComputedStyle(g).float !== 'none') continue;
        let c = g.getBoundingClientRect(); const tn = g.firstChild; if (tn && tn.nodeType === 3) { const k = tn.nodeValue.search(/\S/); if (k < 0) continue; rg.setStart(tn, k); rg.setEnd(tn, k + 1); c = box(rg); } if (!c.width) continue;
        let blk = g.parentElement; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement; const fsz = parseFloat(getComputedStyle(g.parentElement).fontSize); let any = false, has = false; const w3 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
        for (let m; (m = w3.nextNode());) { if (g.contains(m) || (g.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING)) break; if (!m.parentElement.checkVisibility()) continue; for (let j = 0; j < m.nodeValue.length; j++) { if (/\s/.test(m.nodeValue[j])) continue; r2.setStart(m, j); r2.setEnd(m, j + 1); const q = box(r2); if (!q.width) continue; any = true; if (Math.abs((q.top + q.bottom) / 2 - (c.top + c.bottom) / 2) < fsz * 0.7) has = true; } }
        if (any && !has) out.lone.push(`${(blk.innerText || '').replace(/\s+/g, ' ').slice(-12)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`); }
      // 一句话直接放在弹性盒、网格里：每段字、每个排版小块各成一格，中间被 gap 撑开（日课单「相同点 （ 2）」）。整句外面要包一层
      for (const g of document.querySelectorAll('.app :is(.pq-l, .pq-r, .zw, .tw, span[class="alm-nw"])')) { const p = g.parentElement; if (!g.checkVisibility() || !/flex|grid/.test(getComputedStyle(p).display)) continue;
        /* 只数「字」：裸的字、排版的小块；箭头、按钮、印章各占一格是本来就要的。开通卡底下「一年多少、一月多少」本来就是两样 */ const parts = [...p.childNodes].filter((x) => (x.nodeType === 3 ? x.nodeValue.trim() : x.nodeType === 1 && x.matches('.pq-l, .pq-r, .tw, span[class="alm-nw"]'))); if (parts.length < 2 || out.cell.includes(p) || p.matches('.acct-bar p')) continue;
        // 格与格不隔开、都在一行、头尾没有会被收掉的空格：看着就是一句整话，不算
        const mid = parts.map((x) => { r2.selectNode(x); const c = r2.getBoundingClientRect(); return (c.top + c.bottom) / 2; }), line = parseFloat(getComputedStyle(p).fontSize) / 2;
        if (parseFloat(getComputedStyle(p).columnGap) > 0 || Math.max(...mid) - Math.min(...mid) > line || parts.some((x) => x.nodeType === 3 && /^[ \n]|[ \n]$/.test(x.data))) out.cell.push(p); }
      out.cell = out.cell.map((p) => `${p.tagName.toLowerCase()}.${String(p.className).split(' ')[0]}「${p.textContent.trim().slice(0, 14)}」`);
      // 排版说好不拆的词（tidy.tsx 的 TOKEN）拆成了两行：按块把字接起来找词，再看头尾两个字是不是同一行
      const seen = new Set(), re = new RegExp(TOK, FLAGS); const w5 = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT);
      for (let n; (n = w5.nextNode());) { let blk = n.parentElement; if (!blk || !blk.checkVisibility()) continue; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement; if (!blk || seen.has(blk) || blk.closest('.sr, .alm-grid, [aria-hidden=true]') || /vertical/.test(getComputedStyle(blk).writingMode) || blk.getBoundingClientRect().width <= 2 /* 只给读屏的 */) continue; seen.add(blk);
        const at = []; let txt = ''; const w6 = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); for (let m; (m = w6.nextNode());) { let q = m.parentElement; if (!q.checkVisibility()) continue; while (q !== blk && getComputedStyle(q).display.startsWith('inline')) q = q.parentElement; if (q !== blk) { txt += '\n'; at.push(null); continue; } for (let j = 0; j < m.nodeValue.length; j++) { txt += m.nodeValue[j]; at.push([m, j]); } }
        // 挤成竖条：六个字以上、折了三行以上、平均一行不到三个字（左右两栏的列表，右边的日子把左边挤没了）
        { const ys = new Set(); let k = 0, lastTop = null, tail = '', cells = 0, wide = 0; for (let j = 0; j < txt.length; j++) { if (!at[j] || !/\S/.test(txt[j])) continue; rg.setStart(at[j][0], at[j][1]); rg.setEnd(at[j][0], at[j][1] + 1); const c = box(rg); if (!c.width) continue; k++; ys.add(Math.round(c.top / 6)); if (lastTop === null || c.top - lastTop > c.height * 0.6) { tail = ''; cells = 0; lastTop = c.top; } cells++; if (/[\p{L}\p{N}]/u.test(txt[j])) tail += txt[j]; wide = Math.max(wide, c.width); }
          // 末行只剩一个字：过了 tidy 的末几个字会连在一起，剩一个字的多半没过
          if (ys.size >= 2 && tail.length === 1 && cells < 5 /* 「（「咸」）。」一整个括号落在末行，不算孤字 */ && k >= 6 && blk.getBoundingClientRect().width > wide * 5 && !txt.includes('\n')) out.orphan.push(`${txt.replace(/\s+/g, ' ').trim().slice(-12)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`);
          if (k >= 5 && ys.size >= 3 && k / ys.size < 3) out.thin.push(`${txt.replace(/\s+/g, ' ').slice(0, 12)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`); }
        // 挨着的两个全角标点（「）。」「：「」）要收掉半个字；收两次就叠在一起
        for (let j = 0; j + 1 < txt.length; j++) { const a = txt[j], z = txt[j + 1]; if (!at[j] || !at[j + 1] || !((SQC.includes(a) && (SQC + SQO).includes(z)) || (SQO.includes(a) && SQO.includes(z)))) continue; const [p, q] = [at[j], at[j + 1]].map(([m, k]) => { rg.setStart(m, k); rg.setEnd(m, k + 1); return box(rg); }); if (!p.width || !q.width || Math.abs(p.top - q.top) > p.height * 0.6) continue; const f = parseFloat(getComputedStyle(at[j][0].parentElement).fontSize), d = (q.left - p.left) / f; if (d > 0.75 || d < 0.35) out.loose.push(`${txt.slice(Math.max(0, j - 4), j + 4).replace(/\s+/g, ' ')} ${d.toFixed(2)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`); }
        for (const m of txt.matchAll(re)) { const y = [m.index, m.index + m[0].length - 1].map((k) => { if (!at[k]) return null; rg.setStart(at[k][0], at[k][1]); rg.setEnd(at[k][0], at[k][1] + 1); const c = box(rg); return c.width ? c : null; });
          if (y[0] && y[1] && y[1].top - y[0].top > y[0].height * 0.6 && !/^朝[东西南北]$/.test(m[0]) /* 「面朝｜东北」是对的 */ && !/^.{1,3}（/.test(m[0]) /* 「未时（13–15 点，下午）」太长时本来就许在括号前折 */ && Math.max(y[0].width, y[1].width) * m[0].length < blk.clientWidth - parseFloat(getComputedStyle(blk).paddingLeft) - parseFloat(getComputedStyle(blk).paddingRight) /* 比一行还宽的书名（320 宽超大字的「《钦定协纪辨方书》」）只能折 */) out.word.push(`${txt.slice(Math.max(0, m.index - 6), m.index)}【${m[0]}】${txt.slice(m.index + m[0].length, m.index + m[0].length + 4)} ${blk.tagName.toLowerCase()}.${String(blk.className).split(' ')[0]}`); } }
      // 靠右排的短字，结尾是收尾括号：右半格空着，比正文右边线缩进半个字（2026-12-24 过年安排那列日期）
      const tw2 = document.createTreeWalker(document.body, 4);
      for (let n; (n = tw2.nextNode());) { const t = n.data.trimEnd(), e = n.parentElement; if (!/[）」』》〉】]$/.test(t) || !e.checkVisibility() || e.closest('.pq-r, button')) continue; let k = e; while (/^inline/.test(getComputedStyle(k).display)) k = k.parentElement;
        const rr = document.createRange(); rr.selectNodeContents(k); if (!rr.toString().trimEnd().endsWith(t)) continue; rr.setStart(n, t.length - 1); rr.setEnd(n, t.length); const q = rr.getBoundingClientRect(), edge = (x) => { const c = getComputedStyle(x), b = x.getBoundingClientRect(); return b.right - parseFloat(c.paddingRight) - parseFloat(c.borderRightWidth); }, pa = k.parentElement, kb = k.getBoundingClientRect(), pb = pa.getBoundingClientRect();
        if (q.width && Math.abs(q.right - edge(k)) < 1.5 && (/right|end/.test(getComputedStyle(k).textAlign) || (/^(flex|grid)/.test(getComputedStyle(pa).display) /* 行内弹性盒贴着字收窄，末一格的右边不是边线 */ && Math.abs(kb.right - edge(pa)) < 1.5 && kb.left > pb.left + 40 && !pa.matches('.dj-crumb') /* 面包屑从左排，刚好排满一行，不算靠右 */ && kb.width < pb.width * 0.8 && kb.height < q.height * 2.2 /* 左边对齐、折了几行的正文，末行刚好排满，不算靠右（古书论日） */))) out.right.push(`${t.slice(-12)} ${k.tagName.toLowerCase()}.${String(k.className).split(' ')[0]}`); }
      return out; };
module.exports = { measure, TOKEN };
if (require.main === module) (async () => { const b = await engine.launch(); const tot = { start: 0, odd: 0, flush: 0, mid: 0, bad: [], tight: [], split: [], lone: [], end: [], cell: [], word: [], thin: [], orphan: [], loose: [], right: [] };
  const queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n))).filter((s, i) => i % SH[1] === SH[0] - 1);
  await Promise.all(Array.from({ length: +(process.env.JOBS || 5) }, async () => { for (let st; (st = queue.shift());) { let o = null; for (let i = 0; i < 2 && !o; i++) o = await open(b, BASE, st, { width: +W, fs: process.env.FS, dark: !!process.env.DARK }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; } const { page, ctx } = o;
    if (st.run) await st.run(page, R).then(() => R.settle(page)).catch(() => {});
    if (process.env.HTML) await page.evaluate(() => { window.__lsHtml = 1; }); /* HTML=1：没顶格的把那一块的标签打出来，好找是谁排的 */
    const r = await page.evaluate(measure, TOKEN);
    for (const k of ['start', 'flush', 'mid']) tot[k] += r[k];
    for (const k of ['bad', 'tight', 'split', 'lone', 'end', 'cell', 'word', 'thin', 'orphan', 'loose', 'right']) if (r[k].length) tot[k].push(`${st.name}: ${r[k].slice(0, 6).join(' | ')}${r[k].length > 6 ? ` …共${r[k].length}` : ''}`);
    await ctx.close(); } }));
  console.log(`行首开括号 ${tot.start} 个，顶到左边线 ${tot.flush} 个；行中间 ${tot.mid} 个`);
  if (tot.bad.length) console.log(`没顶到左边线：\n${tot.bad.join('\n')}`);
  if (tot.tight.length) console.log(`行中间贴住前一个字：\n${tot.tight.join('\n')}`);
  if (tot.split.length) console.log(`引号里的短词、时辰名拆在两行：\n${tot.split.join('\n')}`);
  if (tot.lone.length) console.log(`箭头、小图单独落在行首：\n${tot.lone.join('\n')}`);
  if (tot.end.length) console.log(`开括号留在行尾：\n${tot.end.join('\n')}`);
  if (tot.cell.length) console.log(`一句话的各段在弹性盒里各成一格：\n${tot.cell.join('\n')}`);
  if (tot.word.length) console.log(`说好不拆的词拆成两行（多半没过 tidy）：\n${tot.word.join('\n')}`);
  if (tot.thin.length) console.log(`挤成竖条（一行不到三个字）：\n${tot.thin.join('\n')}`);
  if (tot.orphan.length) console.log(`末行只剩一个字：\n${tot.orphan.join('\n')}`);
  if (tot.right.length) console.log(`靠右排的字，结尾的括号右边空着半格（用 tidy.tsx 的 endR）：\n${tot.right.join('\n')}`);
  if (tot.loose.length) console.log(`挨着的标点没收半个字（或收了两次；数字是两个标点相距几个字）：\n${tot.loose.join('\n')}`);
  await b.close(); process.exit(tot.right.length || tot.loose.length || tot.orphan.length || tot.thin.length || tot.word.length || tot.bad.length || tot.tight.length || tot.split.length || tot.lone.length || tot.end.length || tot.cell.length ? 1 : 0); })();
