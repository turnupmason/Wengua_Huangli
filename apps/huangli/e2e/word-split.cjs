// 词从中间折（折行点落在分词器认得的一个词中间）。
// node e2e/word-split.cjs <地址> [页名含,…] ；环境变量 W（宽，默认 402）、FS（标准｜大｜超大）、JOBS（同时开几页，默认 5）、CHECK=1（显眼的大字里有拆词就退出码 1）、RESULTS=1 连推算结果页一起查
// 显眼的大字（HERO）一处不许拆：这些地方用 tidyWords()。正文段落只报数，不算错——词都不拆行尾会参差，照中文排版常规。
// 本机 WebKit 的词典和真机 Safari 不同：这里过了只算预筛，以模拟器为准。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
// 显眼：点名的这几处，加上比正文字大一号以上的字（标题、答案的大字）
const HERO = ['p.leaf-sum', 'b.leaf-jieling'];
const measure = (HERO) => {
      const seg = new Intl.Segmenter('zh', { granularity: 'word' }); const out = []; const root = document.querySelector('.app'); if (!root) return out;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const rg = document.createRange(); let n;
      while ((n = w.nextNode())) {
        const t = n.data; if (t.trim().length < 2) continue; const el = n.parentElement; if (!el.checkVisibility || !el.checkVisibility() || el.closest('.sr, [aria-hidden=true], .dj-doc' /* 典籍正文是整段读的书，照中文排版常规按字折 */)) continue;
        rg.selectNodeContents(n); if (rg.getClientRects().length < 2) continue; // 没折行的不用逐字量
        const fs = parseFloat(getComputedStyle(el).fontSize), big = fs >= parseFloat(getComputedStyle(root).fontSize) * 1.1, v = /vertical/.test(getComputedStyle(el).writingMode); /* 竖排的单子：换了栏才是折行 */ let prev = null; const inside = new Set();
        for (const s of seg.segment(t)) if (s.isWordLike && s.segment.length > 1 && s.segment.length <= 4 && /^\p{Script=Han}+$/u.test(s.segment)) for (let k = 1; k < s.segment.length; k++) inside.add(s.index + k);
        if (!inside.size) continue;
        for (let i = 0; i < t.length; i++) {
          rg.setStart(n, i); rg.setEnd(n, i + 1); const c = [...rg.getClientRects()].filter((q) => q.width > 0 && q.height > 0).pop(); if (!c) continue; // 末一个框：iPhone 的 Safari 把一行头一个字连上一行末尾一起量（同 line-start.cjs）
          if (prev && (v ? prev.left - c.left : c.top - prev.top) > fs * 0.6 && inside.has(i)) {
            let blk = el; while (blk && getComputedStyle(blk).display.startsWith('inline')) blk = blk.parentElement;
            out.push({ w: t.slice(Math.max(0, i - 2), i) + '｜' + t.slice(i, i + 2), blk: blk.tagName.toLowerCase() + '.' + String(blk.className).split(' ')[0], hero: (!el.closest('small') && HERO.find((h) => el.closest(h))) || (big ? `${Math.round(fs)}px` : '') });
          }
          prev = c;
        }
      }
      return out;
    };
module.exports = { measure, HERO };
if (require.main === module) (async () => {
  const b = await webkit.launch(); const base = process.argv[2], only = process.argv[3]; const W = +(process.env.W || 402); let total = 0; const byCls = {}, hero = [];
  const queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => !only || only.split(',').some((o) => s.name.includes(o)));
  await Promise.all(Array.from({ length: +(process.env.JOBS || 5) }, async () => { for (let st; (st = queue.shift());) {
    let page, ctx; try { ({ page, ctx } = await open(b, base, st, { width: W, height: 874, fs: process.env.FS })); } catch { console.log('打不开', st.name); continue; }
    await page.waitForTimeout(1500); if (st.run) await st.run(page, R).then(() => R.settle(page)).catch(() => {});
    const r = await page.evaluate(measure, HERO).catch(() => { console.log('没量成', st.name); return []; });
    total += r.length;
    for (const x of r) { (byCls[x.blk] ||= []).push(`${st.name}:${x.w}`); if (x.hero) hero.push(`${st.name} ${x.hero} ${x.blk} ${x.w}`); }
    await ctx.close();
  } }));
  console.log(`宽 ${W} ${process.env.FS || '标准'}：词从中间折共 ${total} 处；显眼的大字里 ${hero.length} 处`);
  for (const h of hero) console.log('  大字', h);
  for (const [k, v] of Object.entries(byCls).sort((a, c) => c[1].length - a[1].length).slice(0, 12)) console.log(' ', v.length, k, v.slice(0, 3).join('  '));
  await b.close();
  if (process.env.CHECK && hero.length) process.exit(1);
})();
