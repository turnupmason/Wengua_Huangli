// 点字的正中，点到的必须是它自己（2026-12-24：初一当天点「初一」打开的是十五：下面那行撑大的点按区盖住了上面的字）。
// node e2e/tap-center.cjs <地址> [页名含,…]　RESULTS=1 连结果页一起查；W 宽（默认 402）；FS 字号（如 超大）；JOBS 同时开几页（默认 4）。有就列出来，退出码 1。
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all'] = process.argv; const R = process.env.RESULTS ? require('./result-audit.cjs') : null;
/** 不给参数：全页量一遍，可疑的记在 window.__tap；{ aim: n } 把第 n 个滑到当中，{ again: n } 再量它一次。 */
const measure = ({ aim, again } = {}) => {
  const SEL = 'button, a[href], summary, select, input, textarea, label, [role=button], [role=switch]', out = [], keep = scrollY, say = (e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || e.type || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  if (aim !== undefined) return void window.__tap[aim].scrollIntoView({ block: 'center', inline: 'nearest' });
  const top = [...document.querySelectorAll('[aria-modal=true], dialog[open], .acct-backdrop, .app-fs-menu')].filter((d) => d.checkVisibility()).pop() ?? document; // 弹层开着，底下的本来就点不到
  window.__tap ??= []; if (again === undefined) window.__tap = [];
  for (const el of again === undefined ? top.querySelectorAll(SEL) : [window.__tap[again]]) {
    if (!el.checkVisibility() || el.disabled || el.className === 'app-skip' || el.closest('[hidden], [aria-hidden=true], [inert]') || getComputedStyle(el).pointerEvents === 'none' || getComputedStyle(el).visibility === 'hidden' || +getComputedStyle(el).opacity === 0) continue;
    if (again === undefined) el.scrollIntoView({ block: 'center', inline: 'nearest' }); const own = el.getBoundingClientRect(), rs = [];
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) rs.push(own); else { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) if (/[^\s\u200b\u2060）」』》〉】〕，。、；：]/.test(n.data) /* 单独一个收了半格的标点，正中就是和后一个的交界，不算 */ && !n.parentElement.closest('.sr') && n.parentElement.checkVisibility()) { const r = document.createRange(); r.selectNodeContents(n); rs.push(...r.getClientRects()); } }
    for (const r of rs) { if (r.width < 4 || r.height < 4) continue;
      const x = (Math.max(r.left, own.left) + Math.min(r.right, own.right)) / 2, y = (r.top + r.bottom) / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight || y < own.top || y > own.bottom) continue; // 横着滑出去的、比屏高的、收起来只给读屏念的
      const h = document.elementFromPoint(x, y), hit = h?.closest(SEL);
      if (!h || h === el || el.contains(h) || (hit && (hit === el || hit.contains(el) || hit.control === el || el.control === hit))) continue;
      out.push(`「${say(el)}」${hit ? `点到「${say(hit)}」` : `被 ${h.tagName.toLowerCase()}.${String(h.className?.baseVal ?? h.className).split(' ')[0]} 挡住`}`); if (again === undefined) window.__tap.push(el); break; } }
  if (again !== undefined) return out[0]; scrollTo(0, keep); return out; };
/** 一口气滑着量，浮条（一滑就收、停下才出）和真 Safari 的粘顶栏都来不及跟上：可疑的一个个滑过去、停稳了再量，还点不中的才算（2026-12-25 五套走查：「联系我们」「回官网」「北」「收到的」都是这样误报的）。 */
const check = async (page) => {
  const rest = async () => { for (let i = 0; i < 2; i++) { await page.waitForTimeout(300); await page.clock.runFor(300); } }, keep = await page.evaluate(() => { window.__tapX = [...document.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)).map((e) => [e, e.scrollLeft]); return scrollY; }), out = []; // 横着滑的一排（选日子的分类）量完滑回原处，后面还要截图
  await page.evaluate(() => scrollTo(0, 0)); await rest(); const n = (await page.evaluate(measure)).length;
  for (let i = 0; i < n; i++) { await page.evaluate(measure, { aim: i }); await rest(); const x = await page.evaluate(measure, { again: i }); if (x) out.push(x); }
  await page.evaluate((y) => { for (const [e, x] of window.__tapX) e.scrollLeft = x; scrollTo(0, y); }, keep); return [...new Set(out)]; };
module.exports = { measure, check };
if (require.main === module) (async () => { const b = await webkit.launch(), all = {}, W = +(process.env.W || 402);
  const queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n))); const n = queue.length;
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { for (let st; (st = queue.shift());) { const o = await open(b, BASE, st, { width: W, fs: process.env.FS || undefined }).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; }
    if (st.run) await st.run(o.page, R).then(() => R.settle(o.page)).catch(() => {}); for (const x of await check(o.page).catch((e) => [String(e.message).split('\n')[0]])) (all[x] ??= []).push(st.name); await o.ctx.close(); } }));
  await b.close(); const k = Object.entries(all); console.log(k.length ? `${n} 屏里点字的正中点错 ${k.length} 种\n${k.map(([x, p]) => `${x}　${p.slice(0, 4).join('、')}${p.length > 4 ? ` …共 ${p.length} 页` : ''}`).join('\n')}` : `${n} 屏，点字的正中点到的都是它自己`); process.exit(k.length ? 1 : 0); })();
