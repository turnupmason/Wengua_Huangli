/**
 * 版面自动检查（2026-12-22）：在页面里跑，量排好的字，不靠人眼。ui-shots.cjs 带 LINT=1 时每页注入一次。
 * 返回 [{ k: 毛病, t: 前后文, at: 元素 }]，同页同一句同一毛病只报一次。
 */
(() => {
  const out = new Map();
  const nameOf = (e) => { const p = []; for (let k = 0; e && k < 3; e = e.parentElement, k++) p.push(e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join(' < '); };
  const add = (k, t, e) => { const key = k + t; if (!out.has(key)) out.set(key, { k, t: t.replace(/\n/g, ' '), at: nameOf(e) }); };
  const css = new WeakMap();
  const cs = (e) => { let c = css.get(e); if (!c) css.set(e, c = getComputedStyle(e)); return c; };
  const CLOSE = '，。、；：！？）」』》〉】', OPEN = '（「『《〈【';
  // 拆在两行里读着别扭的词：等级、日期、常用词
  const WORDS = ['上吉', '次吉', '大凶', '日子', '时辰', '時辰', '宜忌', '保存', '搬家', '入宅', '开业', '開業', '安葬', '周一', '周二', '周三', '周四', '周五', '周六', '周日', '正月', '冬月', '腊月', '个月', '個月', '可用', '能用', '什么', '什麼', '选填', '選填', '朝南', '朝北', '朝东', '朝西', '日本', '惊蛰', '驚蟄', '农历', '農曆', '忌讳', '百忌', '凶星', '吉星', '宝宝'];
  const isFixed = (e) => { for (; e; e = e.parentElement) if (/fixed|sticky/.test(cs(e).position)) return true; return false; };
  const scroller = (e) => { for (; e; e = e.parentElement) { const c = cs(e); if (/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1) return true; } return false; };
  const hidden = (e) => { for (let x = e; x; x = x.parentElement) { const c = cs(x); if (x.tagName === 'DETAILS' && !x.open && !e.closest('summary')?.parentElement?.isSameNode(x)) return true; if (c.visibility === 'hidden' || +c.opacity === 0 || c.clipPath.startsWith('inset(50') || (c.position === 'absolute' && x.offsetWidth <= 1)) return true; } return false; };
  const root = document.querySelector('main') || document.body;
  const blocks = new Map();
  const tw = document.createTreeWalker(root, 4);
  for (let t; (t = tw.nextNode());) {
    if (!t.data.trim()) continue;
    let e = t.parentElement;
    if (!e || e.closest('script,style,option,svg,[aria-hidden=true]') || !e.getClientRects().length || hidden(e) || e.closest('details:not([open]) > :not(summary)')) continue; // 合着的折叠：WebKit 用 content-visibility 藏，仍给位置
    while (e.parentElement && (/^(inline|contents)$/.test(cs(e).display) || cs(e).display === 'inline-block')) e = e.parentElement; // 不断行的小块（inline-block）和外面是同一段
    if (!blocks.has(e)) blocks.set(e, []);
    blocks.get(e).push(t);
  }
  const rg = document.createRange();
  const lines = []; // 每行一个框，查相叠
  for (const [b, nodes] of blocks) {
    const ch = [];
    for (const n of nodes) for (let i = 0; i < n.length; i++) {
      if (/\s/.test(n.data[i])) continue;
      rg.setStart(n, i); rg.setEnd(n, i + 1);
      const r = rg.getBoundingClientRect();
      if (r.width) ch.push({ c: n.data[i], x: r.left, r: r.right, y: r.top, b: r.bottom, n });
    }
    if (!ch.length) continue;
    const ctx = (i) => ch.slice(Math.max(0, i - 10), i).map((x) => x.c).join('') + '｜' + ch.slice(i, i + 8).map((x) => x.c).join('');
    const starts = [0];
    for (let i = 1; i < ch.length; i++) if (ch[i].y > ch[i - 1].y + 6 && ch[i].x < ch[i - 1].x) starts.push(i);
    const tight = ch[starts.at(-1)].b - ch[0].y; void tight;
    for (const s of starts.slice(1)) {
      const a = ch[s - 1].c, c = ch[s].c;
      if (CLOSE.includes(c)) add('行首标点', ctx(s), b);
      if (OPEN.includes(a)) add('行尾开括号', ctx(s), b);
      const w = a + c;
      const gu = b.closest('blockquote, .dj-yuan, .dj-orig, .dj-sec, .dj-table, .dj-verse'); // 古书原文照排，不查拆词
      if (!gu && ch[s - 1].b < ch[s].b && (WORDS.includes(w) || (/\d/.test(a) && /[个個天点點年月日岁歲部项項件]/.test(c)) || /^(农|農)?[正二三四五六七八九十冬腊臘]月$/.test(w) || (/月/.test(a) && /[初廿十]/.test(c) && !/[每逢]/.test(ch[s - 2]?.c)))) add('拆词', ctx(s), b);
    }
    if (starts.length > 1) {
      const tail = ch.slice(starts.at(-1)).filter((x) => !(CLOSE + OPEN + '›').includes(x.c));
      if (tail.length <= 1 && ch.length > 8) add('末行一个字', ctx(starts.at(-1)), b);
    }
    // 出界、被裁
    const scr = scroller(b);
    for (const x of ch) {
      if (!scr && (x.r > innerWidth + 1 || x.x < -1)) { add('出屏幕', ch.map((q) => q.c).join('').slice(0, 24), b); break; }
      let bad = null;
      for (let p = x.n.parentElement; p && p !== root; p = p.parentElement) {
        const c = cs(p); if (c.display === 'inline') continue;
        if (/hidden|clip/.test(c.overflowX + c.overflowY) && c.textOverflow !== 'ellipsis' && c.webkitLineClamp === 'none') {
          const r = p.getBoundingClientRect(); const my = (x.y + x.b) / 2;
          if ((x.r > r.right + 2 && x.x < r.right - 2) || (x.x < r.left - 2 && x.r > r.left + 2) || (x.b > r.bottom + 4 && x.y < r.bottom - 4)) /* 只算切掉一半的；整颗收在外面的是有意不列 */ { bad = p; break; }
        }
        if (/auto|scroll/.test(c.overflowX + c.overflowY)) break;
      }
      if (bad) { add('被裁', ch.map((q) => q.c).join('').slice(0, 24), bad); break; }
    }
    // 标点颜色和前一个字不同
    for (let i = 1; i < ch.length; i++) if (CLOSE.includes(ch[i].c) && ch[i].n !== ch[i - 1].n && ch[i].n.parentElement.matches('.pq-r,.pq-l') && cs(ch[i].n.parentElement).color !== cs(ch[i].n.parentElement.parentElement).color) add('标点颜色不同', ctx(i), b);
    // 字号、对比度
    for (const n of nodes) {
      const p = n.parentElement, c = cs(p), px = parseFloat(c.fontSize);
      if (px > 0 && px < (p.closest('.seal') ? 10.9 : 11.9) && !p.closest('.is-out')) add('字太小 ' + px.toFixed(1), n.data.trim().slice(0, 12), p);
      const col = (s) => { const m = s.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number); if (!m) return null; return s.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
      const fg = col(c.color); let bgs = [], img = false, op = 1;
      for (let q = p; q; q = q.parentElement) { const k = cs(q); op *= +k.opacity; if (k.backgroundImage !== 'none') { img = true; break; } const g = col(k.backgroundColor); if (g && g[3] > 0) { bgs.push(g); if (g[3] === 1) break; } }
      if (!fg || img || op < 1 || p.closest('.alm-cell')) continue; // 月历格的底色画在 ::before 上，量不到
      let base = bgs.length && bgs.at(-1)[3] === 1 ? bgs.pop() : null;
      if (!base) continue;
      while (bgs.length) { const g = bgs.pop(); base = base.map((v, i) => i < 3 ? g[i] * g[3] + v * (1 - g[3]) : 1); }
      const f = fg.slice(0, 3).map((v, i) => v * fg[3] + base[i] * (1 - fg[3]));
      const L = (v) => { const [r, g, z] = v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * z; };
      const l1 = L(f), l2 = L(base.slice(0, 3)), k = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const big = px >= 24 || (px >= 18.6 && +c.fontWeight >= 700);
      if (k < (big ? 3 : 4.5) && !p.closest(':disabled,[aria-disabled=true]')) add('对比度 ' + k.toFixed(1), n.data.trim().slice(0, 12), p);
    }
    const cl = b.closest('[class]') && (() => { for (let q = b; q && q !== root; q = q.parentElement) if (cs(q).webkitLineClamp !== 'none') return q.getBoundingClientRect().bottom; return Infinity; })();
    if (!isFixed(b)) starts.forEach((s, j) => { const seg = ch.slice(s, starts[j + 1] ?? ch.length); if (seg[0].y > cl - 4) return; const pad = (seg[0].b - seg[0].y) * 0.22; lines.push({ b, t: seg.map((x) => x.c).join('').slice(0, 14), x: seg[0].x, r: Math.max(...seg.map((x) => x.r)), y: Math.min(...seg.map((x) => x.y)) + pad, d: Math.max(...seg.map((x) => x.b)) - pad }); });
  }
  lines.sort((a, b) => a.y - b.y);
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length && lines[j].y < lines[i].d - 1; j++) {
    const p = lines[i], q = lines[j];
    if (p.b === q.b || p.b.contains(q.b) || q.b.contains(p.b) || Math.min(p.r, q.r) - Math.max(p.x, q.x) < 3 || Math.min(p.d, q.d) - Math.max(p.y, q.y) < (q.b.matches('.seal') ? -3 : 2)) continue; // 印章有框，离上面的字至少 3px
    add('文字相叠', `${p.t} × ${q.t}`, q.b);
  }
  // 下拉框、输入框里的字放不下
  const cv = document.createElement('canvas').getContext('2d');
  for (const s of root.querySelectorAll('select, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date]):not([type=time])')) {
    if (!s.getClientRects().length || hidden(s)) continue;
    const c = cs(s); cv.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    const v = s.tagName === 'SELECT' ? s.selectedOptions[0]?.textContent ?? '' : s.value || s.placeholder;
    if (cv.measureText(v).width > s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) add('框里放不下', v.slice(0, 26), s);
  }
  // 按钮、链接太小（手机宽度）
  if (innerWidth < 700) for (const e of root.querySelectorAll('button, summary, select, input:not([type=hidden])')) {
    const r = e.getBoundingClientRect(); if (!r.width || hidden(e) || cs(e).display === 'inline' || e.matches('[type=checkbox],[type=radio],[type=file]')) continue;
    if (r.height < 40 && !e.closest('p,dd,li')?.textContent.replace(e.textContent, '').trim()) add('点按区矮 ' + Math.round(r.height), (e.textContent || e.placeholder || '').trim().slice(0, 14), e);
  }
  return [...out.values()];
})()
