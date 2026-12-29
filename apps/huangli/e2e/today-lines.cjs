// 今日页逐天扫排版：同一页换日子、换字号，用 line-start.cjs 那套量法（孤字、箭头落单、词拆开、各段成了格子），
// 另查三样：①宜忌的事名不拆成两行；②首句里折到行首的链接和上一行左边对齐；③「几点好」那行字的上下留白一样多。
// 用法：node e2e/today-lines.cjs <地址> [宽=402] [头一天=2026-12-24] [天数=60] [隔几天=1]　WHO=free 时四格少、别的照样
const { webkit } = require('playwright'), { open } = require('./screens.cjs'), { measure, TOKEN } = require('./line-start.cjs');
const [,, BASE, W = '402', FROM = '2026-12-24', N = '60', STEP = '1'] = process.argv;
const plus = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const extra = () => { const out = [], g = document.createRange(), page = document.querySelector('.today-page');
  const tops = (e) => { g.selectNodeContents(e); return new Set([...g.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 6))).size; };
  for (const e of page.querySelectorAll('.leaf-yiji li a, .leaf-yiji li button')) if (e.checkVisibility() && tops(e) > 1) out.push(`事名拆行：${e.textContent}`);
  for (const p of page.querySelectorAll('.leaf-sum, .leaf-chongsha, .fm-lead')) { if (!p.checkVisibility()) continue; const left = p.getBoundingClientRect().left + parseFloat(getComputedStyle(p).paddingLeft) + parseFloat(getComputedStyle(p).borderLeftWidth);
    for (const a of p.querySelectorAll('a, .dj-inline')) { const r = a.getClientRects()[0]; if (!r) continue; const dx = r.left - left; if (dx > 1.5 && dx < 12) out.push(`折到行首没对齐 ${dx.toFixed(1)}：${a.textContent}`); } }
  const line = page.querySelector('.leaf-yiji')?.getBoundingClientRect().top;
  for (const e of [...page.querySelectorAll('.leaf-hours > button')].filter((x) => x.checkVisibility()).slice(-1)) { g.selectNodeContents(e); const dn = line - Math.max(...[...g.getClientRects()].filter((x) => x.width > 1).map((x) => x.bottom)); if (e.parentElement.nextElementSibling?.matches('.leaf-yiji, :has(+ .leaf-yiji):not(:has(*))') && (dn < 3 || dn > 14)) out.push(`几点好离虚线 ${dn.toFixed(0)}`); }
  for (const e of page.querySelectorAll('.fm-four > *')) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(`四格放不下：${e.textContent}`);
  return out; };
(async () => { const b = await webkit.launch(), bad = new Map(); let n = 0;
  const add = (k, d, fs) => { const v = bad.get(k) ?? []; v.push(`${d}${fs}`); bad.set(k, v); };
  try { const st = { name: '', hash: '#/today', at: `${FROM}T10:05`, ls: { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] }) } };
    const { page } = await open(b, BASE, st, { width: +W });
    for (let i = 0; i < +N; i++) { const d = plus(FROM, i * +STEP);
      if (i) { await page.evaluate((x) => { location.hash = `#/today?d=${x}`; }, d); for (let k = 0; k < 40; k++) { await page.clock.runFor(100); await page.waitForTimeout(40); if (k > 8 && await page.evaluate(() => !!document.querySelector('.leaf-yiji li') && !document.querySelector('.today-page [aria-busy=true]'))) break; } }
      for (const [fs, name] of [['0', ''], ['1', '大'], ['2', '特大'], ['3', '超大']]) { await page.evaluate((f) => { document.documentElement.dataset.fs = f; }, fs); await page.waitForTimeout(60); n++;
        const m = await page.evaluate(measure, TOKEN); for (const k of ['lone', 'cell', 'word', 'orphan', 'thin', 'end', 'split']) for (const x of m[k]) add(`${k}：${x}`, d, name);
        for (const x of await page.evaluate(extra)) add(x, d, name); }
      await page.evaluate(() => { document.documentElement.dataset.fs = '0'; }); }
  } finally { await b.close(); }
  console.log(`今日逐天 宽${W}：量了 ${n} 屏，${bad.size} 种毛病`); for (const [k, v] of bad) console.log(`${k}　×${v.length}（${v.slice(0, 3).join('、')}）`); process.exitCode = bad.size ? 1 : 0; })();
