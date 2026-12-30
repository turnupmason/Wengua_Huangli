// 介绍页体检：字号、字重、行距、字距、圆角各有几种；点得到的够不够 44；横向出不出屏；段尾剩不剩一两个字；行首有没有不该在行首的标点、行首的开括号顶没顶到左边线；词从中间断没断；并排的两栏齐不齐；
// 专页、更新记录也能查：URL 换成那一页，加 QUICK=1 NOASK=1；一次查很多页：PAGES=zeri/,zeri/banjia,app/gengxin（接在 URL 后面），只印不合规矩的（第三十三批）。
// 图有没有宽高、是不是大太多；键盘能不能走完、焦点看不看得见；标题层级。规矩照 docs/decisions/0046 第七节，介绍页自己的那一套写在下面 ALLOW 里。
// 用法（先照 intro-serve.cjs 开好预览）：node docs/site/intro-audit.cjs [输出目录]
//   环境变量：URL=http://127.0.0.1:6431/huangli/  W=320,375,402,768,1280  DARK=1  OPEN=1（折叠都展开再量）  CHECK=1（有不合规矩的退出码 1）  QUICK=1（只量排版，不量页面跳动和键盘）  FAN=1（繁体）  NOASK=1（不逐个点首屏十六件事）
// 最后另用 Chromium 量一遍「页面跳不跳」（CLS，WebKit 不报这个数）：慢字体、首屏那张答案卡晚到，都不该把下面的内容顶下去。
// 本机 WebKit 只算预筛；真机以 iOS 模拟器为准。
const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const URL_ = process.env.URL || 'http://127.0.0.1:6431/huangli/', OUT = process.argv[2];
const WS = (process.env.W || '320,375,402,768,1280').split(',').map(Number);
// 介绍页的一套（页面样式开头那段注释；tests/site-facts.test.ts 对着样式表核，这里对着画出来的核）：
// 黑体 13／14／15／17（「+」「›」两个记号 24），宋体 15／17／20／24，大标题 28／34／44；字重只有 400、600。
// 例外四处，量的时候跳过：顶栏标志、示例里的大日期数字、三选一里那层 8 的圆角、手机外框 30 的圆角。
const ALLOW = {
  fs: /^(13|14|15|17|24) 黑$|^(15|17|20|24|28|34|44) 宋$/,
  fw: /^(400|600) [黑宋]$/,
  lh: /^1\.(2|3|4|5|6|8)$/,
  ls: /^(0\.04|0\.08)em$/,
  radius: /^(4|10|12|16|99)$/,
};
const NAME = { fs: '字号', fw: '字重', lh: '折行的字块行距', ls: '字距', radius: '圆角' };

const measure = () => {
  const R = (n, k = 1) => Math.round(n / k) * k, CJK = /[\u3400-\u9fff]/;
  const seen = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05 && el.checkVisibility?.() !== false; };
  const path = (el) => { const one = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].filter((c) => !/^k[tw]$/.test(c)).slice(0, 2).map((c) => '.' + c).join(''); return `${el.parentElement ? one(el.parentElement) + ' > ' : ''}${one(el)}`; };
  const say = (el, t) => `${path(el)} «${(t ?? el.textContent).trim().replace(/\s+/g, ' ').slice(0, 20)}»`;
  const out = { fs: {}, fw: {}, lh: {}, ls: {}, radius: {}, left: {}, tap: [], over: [], orphan: [], lineStart: [], flush: [], wraps: [], pair: [], img: [], heads: [], focus: [], width: document.documentElement.scrollWidth };
  const add = (bag, key, el, t) => { const x = (bag[key] ??= { n: 0, at: say(el, t) }); x.n++; };
  const blockOf = (el) => { let b = el; while (b !== document.body && /^inline/.test(getComputedStyle(b).display)) b = b.parentElement; return b; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), lhSeen = new Set(), leftSeen = new Set();
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.trim(), el = n.parentElement; if (!t || !seen(el) || el.closest('script, style, [aria-hidden=true], .ri b, .sn-brand, .brand')) continue; // 大日期、标志是例外
    const c = getComputedStyle(el), px = parseFloat(c.fontSize), serif = /Serif|Songti|STSong|Times/.test(c.fontFamily.replace(/'?WenguaDot'?,\s*/, '').split(',')[0]);
    add(out.fs, `${R(px, 0.5)} ${serif ? '宋' : '黑'}`, el, t); add(out.fw, `${c.fontWeight} ${serif ? '宋' : '黑'}`, el, t);
    if (c.letterSpacing !== 'normal' && parseFloat(c.letterSpacing)) add(out.ls, `${(parseFloat(c.letterSpacing) / px).toFixed(2)}em`, el, t);
    if (el.closest('.shu')) continue; // 竖排的（老书那一页、三柱、书封题签）：下面量的行都是横排的
    const blk = blockOf(el), bc = getComputedStyle(blk);
    const rg = document.createRange(); rg.selectNodeContents(blk);
    const lines = [...new Set([...rg.getClientRects()].filter((q) => q.width > 2 && q.height < parseFloat(bc.fontSize) * 2.4).map((q) => Math.round(q.top / 4)))].length;
    if (!lhSeen.has(blk)) { lhSeen.add(blk); if (lines >= 2 && !blk.closest('table') && [...blk.children].every((k) => /^inline/.test(getComputedStyle(k).display))) add(out.lh, (parseFloat(bc.lineHeight) / parseFloat(bc.fontSize)).toFixed(1), blk); }
    if (!leftSeen.has(blk)) { leftSeen.add(blk); const r1 = document.createRange(); r1.selectNodeContents(n); const q = r1.getClientRects()[0]; if (q && !/center|right|end/.test(bc.textAlign) && q.left < innerWidth * 0.45 && !blk.closest('.sn, .looks-row, table, .gfoot')) add(out.left, String(R(q.left)), el, t); }
  }
  // 段尾孤字、行首标点：一行一行量
  for (const blk of document.querySelectorAll('main p, main li, main dd, main summary, main h1, main h2, main h3, main h4, main figcaption, main td, main th')) {
    if (!seen(blk) || blk.querySelector('p, li, dd, h1, h2, h3, h4, table, details, img') || [blk, blk.childElementCount === 1 && blk.firstElementChild].some((x) => x && /flex|grid/.test(getComputedStyle(x).display))) continue; // 弹性排版的块里是几样东西，不是一段话
    const tw = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT), rows = new Map();
    for (let n; (n = tw.nextNode());) if (!n.parentElement.closest('.shu')) for (let i = 0; i < n.data.length; i++) {
      if (/\s/.test(n.data[i])) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0]; if (!q || !q.width) continue;
      const mid = q.top + q.height / 2; // 中线落在哪一行的上下之间就算哪一行（一行里字号不一样也分得对）
      const row = [...rows.values()].find((x) => mid > x.top && mid < x.bottom) ?? rows.set(rows.size, { top: q.top, bottom: q.bottom, cs: [] }).get(rows.size - 1);
      row.cs.push([q.left, n.data[i], q.width, parseFloat(getComputedStyle(n.parentElement).fontSize)]);
    }
    const ls = [...rows.values()].sort((a, b) => a.top - b.top).map((x) => x.cs.sort((a, b) => a[0] - b[0]).map((c) => c[1]).join(''));
    // 行首的开括号顶到左边线（第四轮）：全角括号左半格是空的，不收就缩进半个字。原来脚本里段首那一条从没生效，八部书名在 iPhone 上全缩着
    const bs = getComputedStyle(blk), x0 = blk.getBoundingClientRect().left + parseFloat(bs.paddingLeft) + parseFloat(bs.borderLeftWidth);
    if (!rows.size) continue; // 整块都是竖排的
    if (!/center|right|end/.test(bs.textAlign)) for (const x of rows.values()) { const [l, ch, w, f] = x.cs.reduce((a, b) => (b[0] < a[0] ? b : a)); if (/[（「『《〈【]/.test(ch) && Math.abs(l - x0 + (w > f * 0.75 ? f / 2 : 0)) > f * 0.2) out.flush.push(`${say(blk)} 「${x.cs.map((c) => c[1]).join('').slice(0, 8)}」差 ${R(l - x0 + f / 2)}`); }
    if (ls.length < 2) continue;
    const last = ls[ls.length - 1].replace(/[\s，。、；：！？）」』》”’.,;:!?)›]/g, '');
    if (CJK.test(last) && [...last].length <= 2 && !blk.closest('.cmp, .more, .ask-list, .tomes, .zoo' /* 对照表的格子；很窄时四个字的格子有意折成两行各两个字；书封下面只写朝代；生肖一格里日期、星期居中排两行 */)) out.orphan.push(`${say(blk)} 末行「${ls[ls.length - 1]}」`);
    ls.slice(1).forEach((l) => { if (/^[，。、；：！？）」』》”’]/.test(l)) out.lineStart.push(`${say(blk)} 行首「${l.slice(0, 4)}」`); });
  }
  // 词从中间断：每个字块里的字逐个量位置，记下每个折行点（前后两个字紧挨着、后一个字落到下一行）；是不是断在词中间回到 Node 里用分词判（见下面 midWord）
  const groups = new Map(), ew = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n; (n = ew.nextNode());) {
    if (n.nodeType === 1) { const d = getComputedStyle(n).display; if (n.tagName === 'BR' || !/^inline|none|contents/.test(d)) groups.get(blockOf(n.parentElement))?.push(null); continue; } // 换了一块：前后不算挨着
    const el = n.parentElement; if (!n.data || !seen(el) || el.closest('script, style, select, noscript, [aria-hidden=true], .shu')) continue;
    const blk = blockOf(el), g = groups.get(blk) ?? groups.set(blk, []).get(blk);
    for (let i = 0; i < n.data.length; i++) {
      const ch = n.data[i]; if (/\s/.test(ch)) { g.push({ ch: ch === '\u00a0' ? ch : ' ' }); continue; }
      const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0];
      g.push(q && q.width ? { ch, top: q.top, bottom: q.bottom, w: q.width } : { ch });
    }
  }
  for (const [blk, g] of groups) {
    const breaks = [], ws = []; let text = '';
    g.forEach((x, i) => { const pv = g[i - 1]; if (x && pv && x.top != null && pv.top != null && (x.top + x.bottom) / 2 > pv.bottom) breaks.push(text.length); text += x ? x.ch : '\n'; ws.push(x ? x.w ?? 4 : 0); });
    const gc = getComputedStyle(blk), room = blk.clientWidth - parseFloat(gc.paddingLeft) - parseFloat(gc.paddingRight);
    if (breaks.length) out.wraps.push({ at: path(blk), tag: blk.tagName.toLowerCase(), text, breaks, ws, room });
    // 段尾孤字再量一遍：上面那一遍按整块量，清单一条里正文后面另起一行的小字会把正文的末行盖住；这里按「中间没隔着别的块」的一截一截量
    if (/flex|grid/.test(getComputedStyle(blk).display) || blk.closest('.cmp, .more, .ask-list, .tomes, .zoo') || !blk.closest('main')) continue;
    let run = []; for (const x of [...g, null]) {
      if (x) { if (x.top != null) run.push(x); continue; }
      const rows = []; for (const c of run) { const mid = (c.top + c.bottom) / 2, r = rows.find((y) => mid > y.top && mid < y.bottom); if (r) r.s += c.ch; else rows.push({ top: c.top, bottom: c.bottom, s: c.ch }); }
      rows.sort((a, z) => a.top - z.top); const end = rows.length > 1 ? rows[rows.length - 1].s : '', bare = end.replace(/[\s，。、；：！？）」』》”’.,;:!?)›]/g, '');
      if (CJK.test(bare) && [...bare].length <= 2) { const msg = `${say(blk, run.map((c) => c.ch).join(''))} 末行「${end}」`; if (!out.orphan.some((o) => o.endsWith(`末行「${end}」`))) out.orphan.push(msg); }
      run = [];
    }
  }
  // 不拆的一块（包了词、清单一项、段尾、手工 .nw）比它所在的格子还宽，就会顶出格子：窄栏里最容易出
  for (const sp of document.querySelectorAll('span.kw, span.kt, span.nw')) {
    if (!seen(sp) || sp.closest('.looks-row') || sp.querySelector('span.kw, span.kt')) continue; // 里头还包着词的整块：看里头的词
    const blk = blockOf(sp.parentElement), bc = getComputedStyle(blk), br = blk.getBoundingClientRect();
    const edge = br.right - parseFloat(bc.paddingRight) - parseFloat(bc.borderRightWidth), over = Math.max(...[...sp.getClientRects()].map((q) => q.right)) - edge;
    if (over > 1) out.over.push(`${say(blk, sp.textContent)} 不拆的一块顶出格子 ${Math.round(over)}`);
  }
  for (const el of document.querySelectorAll('*')) {
    if (!seen(el)) continue; const c = getComputedStyle(el), r = el.getBoundingClientRect();
    const box = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && parseFloat(c.borderLeftWidth) > 0);
    if (box && r.width > 30 && parseFloat(c.borderTopLeftRadius) > 0 && !el.matches('.sample-switch button, .phone')) add(out.radius, String(Math.min(R(parseFloat(c.borderTopLeftRadius)), 99)), el);
    const scrolls = el.closest('.looks-row');
    if (!scrolls && r.right > innerWidth + 1 && r.width <= innerWidth && el.textContent.trim() && !el.children.length) out.over.push(`${say(el)} 出屏 ${Math.round(r.right - innerWidth)}`);
    // 能点的：句子里的小字链接不算（规矩里的例外），别的要够 44
    if (el.matches('a, button, summary, select, input') && !el.closest('[hidden]')) {
      const host = el.parentElement.matches('span.nw, span.ki') ? el.parentElement.parentElement : el.parentElement; // 不拆的一块只是把链接和后面的字拴在一起，句子还是外面那句
      const inline = el.matches('a') && c.display === 'inline' && host.matches('p, li, dd, td, span, small') && host.textContent.trim().length > el.textContent.trim().length + 4;
      const whole = getComputedStyle(el, '::after').position === 'absolute' ? el.closest('li, figure, div')?.getBoundingClientRect() : null; // 「整张都能点」的：链接铺满整张卡
      const box2 = whole ?? r;
      if (!inline && (box2.height < 43.5 || box2.width < 43.5)) out.tap.push(`${say(el)} ${R(box2.width)}×${R(box2.height)}`);
    }
    if (el.matches('img')) { const need = el.getAttribute('width') && el.getAttribute('height'); const k = el.naturalWidth / (r.width * 3); if (!need) out.img.push(`${el.getAttribute('src')} 没写宽高`); if (!el.alt && !el.closest('a')?.textContent.trim()) out.img.push(`${el.getAttribute('src')} 没有 alt`); if (k > 1.6 && !el.closest('a[download]') /* 点了就下载原图的 */) out.img.push(`${el.getAttribute('src')} 原图 ${el.naturalWidth} 宽，页面上只用 ${R(r.width)}（三倍屏的 iPhone 要 ${R(r.width * 3)}）`); }
    if (el.matches('h1, h2, h3, h4')) out.heads.push(`${el.tagName.toLowerCase()} ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}`);
  }
  // 两栏并排的齐不齐（第三轮）：月度、年度逐行同一条线起头；价格清单分两栏时，两栏最后一格的字高低差不超过一行；
  // 推算左栏的小表和右边的卡底边齐；日课单样张不比左栏矮。
  const box = (el) => el.getBoundingClientRect(), beside = (a, b) => a && b && seen(a) && seen(b) && box(a).right <= box(b).left + 1;
  const textBottom = (el) => { const g = document.createRange(); g.selectNodeContents(el); return Math.max(...[...g.getClientRects()].filter((q) => q.width > 1).map((q) => q.bottom)); };
  const [mo, yr] = document.querySelectorAll('.opts > .opt');
  if (beside(mo, yr)) [...mo.children].forEach((k, i) => { const d = Math.abs(box(k).top - box(yr.children[i]).top); if (d > 1) out.pair.push(`月度、年度第 ${i + 1} 行起头差 ${R(d)}`); });
  for (const ul of document.querySelectorAll('.plan .fold ul')) {
    if (!seen(ul)) continue;
    const cols = new Map(); for (const li of ul.children) if (!li.matches('.wide')) cols.set(Math.round(box(li).left), textBottom(li));
    const b = [...cols.values()]; if (b.length === 2 && Math.abs(b[0] - b[1]) > 26) out.pair.push(`${say(ul)} 两栏最后一格的字差 ${R(Math.abs(b[0] - b[1]))}，超过一行`);
  }
  const fb = document.querySelector('#tools .freebie'), feat = document.querySelector('#tools .feat');
  if (beside(fb, feat) && box(fb).bottom < box(feat).bottom - 1) out.pair.push(`推算左栏的小表比右边的卡矮 ${R(box(feat).bottom - box(fb).bottom)}`);
  const pl = document.querySelector('.pro > div'), pf = document.querySelector('.pro > figure');
  if (beside(pl, pf) && box(pf).bottom < box(pl).bottom - 1) out.pair.push(`日课单样张比左栏矮 ${R(box(pl).bottom - box(pf).bottom)}`);
  // 弹性、网格容器里直接放字：排字包的小段会各成一项，中间多出空档（专页图例「可以 考虑」，第三十三批）
  for (const e of document.querySelectorAll('.w, .zh, .pq-l, .pq-r')) if (/flex|grid/.test(getComputedStyle(e.parentElement).display)) out.pair.push(`弹性容器里直接放了字：${say(e.parentElement)}`);
  // 从头推一遍（第三十三批）：一、二两步并排时两张图顶底都齐；八本书封排成一排八本或两排四本；题签和「没提」「宜」不压在一起
  const [r1, r2] = document.querySelectorAll('.ri, .ye');
  if (beside(r1, r2) && (Math.abs(box(r1).top - box(r2).top) > 1 || Math.abs(box(r1).bottom - box(r2).bottom) > 1)) out.pair.push('「先认日子」「翻书，先看一部」两张图不齐');
  const books = [...document.querySelectorAll('.tomes > li')], shelf = new Set(books.map((x) => Math.round(box(x).top))).size;
  if (document.querySelector('#why') && (books.length !== 8 || shelf !== (innerWidth >= 720 ? 1 : 2))) out.pair.push(`八本书封排成了 ${shelf} 排`);
  for (const t of document.querySelectorAll('.tome')) { const q = box(t.querySelector('b')), i = [...t.querySelectorAll('i')].find(seen); if (!i || q.bottom > box(t).bottom - 2 || (box(i).left < q.right - 1 && box(i).top < q.bottom)) out.pair.push(`书封 ${t.textContent} 题签和说法压在一起，或出了封面`); }
  return out;
};
// 词从中间断（第三轮）：折行点不在分词（Intl.Segmenter，和 App 分享图 shareImage.ts 的 words() 同一个办法）给的词头上，就是把一个词拆成了两行。
// 另五条：「不」「没」「别」和后面的词连着；分词器不认得的行话、书名不拆（词表在页面里，keepRanges.terms()，这里读出来用）；
// 分词切出来的单字里，不是虚字（页面里那一串，keepRanges.func()）的两三个挨在一起，当它不认得的一个词，不拆；
// 一句（一个分句）最后一个字不单独甩到下一行（「往后不用再｜翻。」），头一个字不单独留在上一行末（「小六壬，点｜「分享图片」」）；数字和后面的量词（「20 项」「5.99 美元」）不拆；清单、表格里顿号、逗号分开的一项（八个字以内）整项不拆，正文里用顿号并列的几项也一样。
// 只有正文长段落（p、dd，五十个汉字以上）里分词器切不准的可以进 WRAP_OK；清单、标题、按钮、卡片里的短句一处都不许有。
const SEG = new Intl.Segmenter('zh', { granularity: 'word' }), HAN = /[\u3400-\u9fff]/, SEP = /[，。、；：！？（）,;:!?()\n]/;
const WRAP_OK = [];
const midWord = (m) => m.wraps.flatMap(({ at, tag, text, breaks, ws, room }) => {
  const starts = new Set(); for (const s of SEG.segment(text)) starts.add(s.index);
  const terms = []; if (m.terms) for (const x of text.matchAll(new RegExp(m.terms, 'g'))) terms.push([x.index, x.index + x[0].length]);
  let run = null; if (m.func) for (const x of SEG.segment(text)) { if (x.segment.length !== 1 || !HAN.test(x.segment) || m.func.includes(x.segment)) run = null; else if (run && run[1] === x.index && x.index - run[0] < 4) run[1]++; else terms.push(run = [x.index, x.index + 1]); }
  const list = /^(li|dd|dt|td|th)$/.test(tag), prose = /^(p|dd)$/.test(tag) && [...text].filter((c) => HAN.test(c)).length >= 50;
  return breaks.flatMap((i) => {
    const a = text[i - 1], b = text[i];
    if (HAN.test(a) && /[，。、；：！？]/.test(text[i - 2] || '') && /[\u3400-\u9fff「《（]/.test(b)) return [`${at} 行尾只一个字就折行，拆开「${text.slice(Math.max(0, i - 8), i)}｜${text.slice(i, i + 8)}」`];
    if (/\d[–—-]$/.test(text.slice(0, i)) && /\d/.test(b)) return [`${at} 数字的起止拆开「${text.slice(Math.max(0, i - 8), i)}｜${text.slice(i, i + 8)}」`]; // 「只有 9–｜11 点能用」
    if (!HAN.test(b)) return []; // 后一个字是汉字的才管；西文、标点浏览器自己有规矩
    const sep = (k) => SEP.test(text[k]) && !(/[,:]/.test(text[k]) && /\d/.test(text[k + 1] || '')); // 数字里的逗号、冒号不算分隔
    let lo = i, hi = i; while (lo > 0 && !sep(lo - 1)) lo--; while (hi < text.length && !sep(hi)) hi++;
    const item = text.slice(lo, hi), show = `${text.slice(Math.max(lo, i - 8), i)}｜${text.slice(i, Math.min(hi, i + 8))}`;
    const why = /\d ?$/.test(text.slice(0, i)) ? '数字和量词' : !HAN.test(a) ? '' : !starts.has(i) ? '词' : /[不没别沒別]/.test(a) && starts.has(i - 1) ? '「' + a + '」和后面的词' : terms.some(([s, e]) => s < i && i < e) ? '行话' : /[，。、；：！？]/.test(text[i + 1] || '') ? '行首只一个字就到标点，' : (list || text[lo - 1] === '、' || text[hi] === '、') && item.trim().length <= 8 && ws.slice(lo, hi + 1).reduce((k, x) => k + x, 0) <= room /* 格子比这一项还窄的，只好在项里照词折 */ ? (list ? '清单里的一项' : '顿号并列的一项') : '';
    if (!why || (prose && WRAP_OK.some((k) => { const j = item.indexOf(k); return j >= 0 && j < i - lo && i - lo < j + k.length; }))) return [];
    return [`${at} ${why}拆开「${show}」`];
  });
});
const judge = (m) => [
  ...Object.entries(ALLOW).flatMap(([k, rx]) => Object.entries(m[k]).filter(([v]) => !rx.test(v)).map(([v, x]) => `${NAME[k]} ${v}（${x.n} 处）：${x.at}`)),
  ...m.tap.map((x) => '不够 44：' + x), ...m.over.map((x) => '出屏：' + x), ...m.orphan.map((x) => '段尾孤字：' + x), ...m.lineStart.map((x) => '行首标点：' + x), ...m.flush.map((x) => '行首括号没顶到左边线：' + x), ...midWord(m).map((x) => '词从中间断：' + x), ...m.pair.map((x) => '并排对不齐：' + x), ...m.img.map((x) => '图：' + x), ...m.focus.map((x) => '焦点看不见：' + x),
  ...(m.width > m.vw ? [`整页比屏宽：${m.width} > ${m.vw}`] : []),
];
// 专页一次查很多页：一个浏览器从头开到尾，不合规矩的一句印一次，写明有几页、举一页
async function manyPages(pages) {
  const b = await webkit.launch(); let bad = 0;
  for (const w of WS) {
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, colorScheme: process.env.DARK ? 'dark' : 'light', locale: process.env.FAN ? 'zh-TW' : 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage(), found = new Map(); let cuts = 0;
    await p.goto(URL_ + (process.env.FAN ? '?lang=zh-Hant' : ''), { waitUntil: 'load' }); // 不拆的行话、虚字两张表在介绍页里，server/typeset.ts 照抄
    const [terms, func] = await p.evaluate(() => [window.keepRanges?.terms?.(), window.keepRanges?.func?.()]);
    for (const at of pages) {
      const res = await p.goto(URL_ + at + (process.env.FAN ? '?lang=zh-Hant' : ''), { waitUntil: 'load' });
      if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await p.evaluate(() => document.fonts.ready);
      const m = await p.evaluate(measure); Object.assign(m, { vw: w, terms, func }); cuts += m.wraps.reduce((k, x) => k + x.breaks.length, 0);
      for (const x of [...(res.status() === 200 ? [] : [`打不开：${res.status()}`]), ...judge(m)]) (found.get(x) ?? found.set(x, []).get(x)).push(at);
    }
    bad += found.size;
    console.log(`\n== ${w} 宽${process.env.DARK ? ' 深色' : ''}${process.env.FAN ? ' 繁体' : ''} ${pages.length} 页，${cuts} 个折行点，不合规矩 ${found.size} 种`);
    for (const [x, at] of [...found].sort((a, z) => z[1].length - a[1].length)) console.log(`  ✗ ${at.length} 页（${at[0]}） ${x}`);
    await c.close();
  }
  await b.close();
  if (process.env.CHECK && bad) process.exit(1);
}
(async () => {
  if (process.env.PAGES) return manyPages(process.env.PAGES.split(',').map((x) => x.trim()).filter(Boolean));
  const b = await webkit.launch(); let bad = 0; const all = {};
  for (const w of WS) {
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, colorScheme: process.env.DARK ? 'dark' : 'light', locale: process.env.FAN ? 'zh-TW' : 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+08:00'));
    await p.goto(URL_, { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: 'p, li, dd, summary { text-wrap-style: auto; }' }); // 苹果上不用 pretty（页面里靠 @supports 分开），本机的 WebKit 分不出来，这里照苹果的量
    if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await p.evaluate(async () => { await Promise.all([...document.images].map((im) => { im.loading = 'eager'; return im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }); })); await document.fonts.ready; });
    await p.waitForTimeout(800);
    const m = await p.evaluate(measure); m.vw = w; m.terms = await p.evaluate(() => window.keepRanges?.terms?.()); m.func = await p.evaluate(() => window.keepRanges?.func?.());
    const j = judge(m); bad += j.length; all[w] = m; const mw = j.filter((x) => x.startsWith('词从中间断')).length;
    console.log(`\n== ${w} 宽${process.env.DARK ? ' 深色' : ''}${process.env.OPEN ? ' 全展开' : ''}`);
    for (const k of Object.keys(NAME)) console.log(`${NAME[k]} ${Object.keys(m[k]).length} 种：${Object.entries(m[k]).sort((a, z) => z[1].n - a[1].n).map(([v, x]) => `${v}×${x.n}`).join('  ')}`);
    console.log(`左边线 ${Object.keys(m.left).length} 条：${Object.entries(m.left).sort((a, z) => z[1].n - a[1].n).slice(0, 8).map(([v, x]) => `${v}×${x.n}`).join('  ')}`);
    console.log(`词从中间断 ${mw} 处（量了 ${m.wraps.reduce((k, x) => k + x.breaks.length, 0)} 个折行点）`);
    console.log(j.length ? j.map((x) => '  ✗ ' + x).join('\n') : '  都合规矩');
    // 首屏那张答案卡的字是点了才换的：十六件事逐个点一遍，只看这张卡（和它下面那条链接）里词断没断、不拆的一块顶没顶出格子、段尾剩没剩一两个字。
    // 收起、展开是同一张卡，只在收起那遍点；NOASK=1 不点。
    if (!process.env.OPEN && !process.env.NOASK) {
      const askBad = [], inCard = (x) => /\.ask-(out|more|[tdns])\b/.test(typeof x === 'string' ? x : x.at); let n = 0;
      for (const e of await p.$$eval('.ask-list a[data-e]', (xs) => xs.map((x) => x.dataset.e))) {
        await p.evaluate((x) => document.querySelector(`.ask-list a[data-e="${x}"]`).click(), e); // 只为换字：直接触发，不走鼠标（贴顶的导航条会挡住滚上去的头一格）
        await p.waitForFunction(() => { const t = document.querySelector('.ask-out .ask-t')?.textContent ?? ''; return t && !/正在查|[还還]在算/.test(t); }, null, { timeout: 15000 }).catch(() => {});
        await p.waitForTimeout(150); n++;
        const k = await p.evaluate(measure); k.terms = m.terms; k.func = m.func; k.wraps = k.wraps.filter(inCard);
        const say = await p.evaluate(() => [...document.querySelectorAll('.ask-out > *, .ask-more:not([hidden])')].map((x) => x.textContent.trim()).filter(Boolean).join('｜'));
        askBad.push(...[...midWord(k).map((x) => '词从中间断：' + x), ...k.over.filter(inCard).map((x) => '出屏：' + x), ...k.orphan.filter(inCard).map((x) => '段尾孤字：' + x)].map((x) => `${e}「${say}」 ${x}`));
      }
      bad += askBad.length;
      console.log(`首屏 ${n} 件事逐个点，答案卡里不合规矩 ${askBad.length} 处`); askBad.forEach((x) => console.log('  ✗ ' + x));
    }
    await c.close();
  }
  await b.close();
  // 页面跳不跳：字体故意晚 1.2 秒到、首屏预告晚 1.5 秒到，量到 4 秒
  const cb = await chromium.launch();
  for (const w of process.env.QUICK ? [] : WS) {
    const c = await cb.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+08:00'));
    await p.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); await r.continue().catch(() => {}); });
    await p.route('**/api/almanac/teaser?*', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
    await p.addInitScript(() => { window.__cls = 0; window.__shift = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shift.push(e.value.toFixed(4) + ' ' + (e.sources || []).map((x) => x.node && (x.node.className || x.node.nodeName)).slice(0, 2).join(',')); } }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(URL_, { waitUntil: 'load' }); await p.waitForTimeout(4000);
    const cls = await p.evaluate(() => [window.__cls, window.__shift]);
    console.log(`${w} 宽 页面跳动 CLS ${cls[0].toFixed(4)}${cls[1].length ? '：' + cls[1].slice(0, 4).join('；') : ''}`);
    if (cls[0] > 0.02) { bad++; console.log('  ✗ 页面跳了（过 0.02）'); }
    (all[w] ??= {}).cls = cls[0];
    // 键盘走一遍（Chromium 按 Tab 就走链接；WebKit 要另开系统设置）：每一站都要看得见焦点框，能点的都走得到
    if (process.env.OPEN) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const stops = await p.evaluate(() => [...document.querySelectorAll('a[href], button, summary, select, [tabindex="0"]')].filter((e) => e.checkVisibility?.() !== false && !e.closest('[hidden]')).length);
    const seenStops = new Set(), dim = [];
    for (let i = 0; i < stops + 5; i++) {
      await p.keyboard.press('Tab');
      const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e); return { k: e.tagName + '|' + (e.getAttribute('href') || e.id || e.textContent.trim().slice(0, 16)) + '|' + Math.round(e.getBoundingClientRect().top + scrollY), ok: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2, t: e.textContent.trim().slice(0, 16) }; });
      if (!f || seenStops.has(f.k)) continue; seenStops.add(f.k); if (!f.ok) dim.push(f.t);
    }
    console.log(`${w} 宽 键盘走到 ${seenStops.size}/${stops} 站${dim.length ? '；焦点看不见：' + dim.join('、') : ''}`);
    if (seenStops.size < stops || dim.length) { bad++; console.log('  ✗ 键盘没走全，或焦点框看不见'); }
    await c.close();
  }
  await cb.close();
  if (OUT) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/intro-audit${process.env.DARK ? '-dark' : ''}${process.env.OPEN ? '-open' : ''}.json`, JSON.stringify(all, null, 1)); }
  if (process.env.CHECK && bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
