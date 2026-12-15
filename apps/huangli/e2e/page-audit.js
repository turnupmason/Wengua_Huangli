// 页面自查（2026-12-13）：在浏览器里对当前页求值，回 { contrast, target, hscroll }。
// contrast：对比度低于 WCAG 4.5（大字 3）的字；target：小于 24px 的可点元素；hscroll：整页能否横滑。
// 背景只看 background-color（伪元素、背景图上的字会误报，如日历选中格）；先展开全部 <details> 再跑，等展开动画停了再量。
// 用法：开发服务器上 eval(await (await fetch('/@fs/<仓库绝对路径>/apps/huangli/e2e/page-audit.js')).text())
(() => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mix = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } } let bg = { r: 255, g: 255, b: 255, a: 1 }; if (document.documentElement.matches('[data-theme=dark]') || matchMedia('(prefers-color-scheme: dark)').matches) bg = parse(getComputedStyle(document.body).backgroundColor) || bg; for (let i = stack.length - 1; i >= 0; i--) bg = mix(stack[i], bg); return bg; };
  const opa = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden],[aria-hidden=true]'); };
  const out = { contrast: [], target: [] }; const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    if (el.closest('svg,canvas,.sr-only')) continue;
    const s = getComputedStyle(el); const fg0 = parse(s.color); if (!fg0) continue; const o = opa(el); const bg = bgOf(el); const fg = mix({ ...fg0, a: fg0.a * o }, bg);
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(s.fontSize), w = +s.fontWeight; const large = px >= 24 || (px >= 18.66 && w >= 700); const need = large ? 3 : 4.5;
    if (ratio < need) out.contrast.push([ratio.toFixed(2), need, px, el.tagName.toLowerCase() + '.' + [...el.classList].join('.'), (el.closest('[class]')?.className || '').toString().slice(0, 40), t.textContent.trim().slice(0, 24)]);
  }
  for (const el of document.querySelectorAll('button,a[href],[role=button],summary,select,input,label[for]')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.height < 24 || r.width < 24) out.target.push([Math.round(r.width), Math.round(r.height), el.tagName.toLowerCase() + '.' + [...el.classList].join('.'), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)]);
  }
  const uniq = (a) => { const m = new Map(); for (const x of a) { const k = x.slice(0, 4).join('|'); if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
  out.contrast = uniq(out.contrast).sort((a, b) => a[0] - b[0]); out.target = uniq(out.target);
  out.hscroll = document.documentElement.scrollWidth > innerWidth;
  return out;
})()
