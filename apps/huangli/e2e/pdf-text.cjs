/**
 * 读 Chromium 出的 PDF 每一页上的字（不装依赖）：走查用它看「最后一页是不是只剩落款」。
 * 只认 page.pdf() 出的那种：对象不压进对象流、字体带 ToUnicode、字用十六进制串（Tj／TJ）。别的 PDF 不保证。
 * pdfPages(buf) → 每页一个字符串，按页序；字是按画的先后连起来的，没有换行。
 * 自检：node e2e/pdf-text.cjs <文件.pdf> 打印每页前 80 个字。
 */
const zlib = require('zlib');

function pdfPages(buf) {
  const s = buf.toString('latin1');
  const objs = new Map();
  for (const m of s.matchAll(/(\d+) 0 obj\b([\s\S]*?)endobj/g)) objs.set(+m[1], m[2]);
  const stream = (body) => { const a = body.indexOf('stream'); if (a < 0) return ''; const from = body.indexOf('\n', a) + 1; const raw = Buffer.from(body.slice(from, body.lastIndexOf('endstream')), 'latin1'); try { return zlib.inflateSync(raw).toString('latin1'); } catch { return raw.toString('latin1'); } };
  const dictOf = (body) => body.slice(0, body.indexOf('stream') < 0 ? undefined : body.indexOf('stream'));
  const hex = (h) => { let out = ''; for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return out; };
  const cmaps = new Map();
  const cmapOf = (fontRef) => {
    if (cmaps.has(fontRef)) return cmaps.get(fontRef);
    const map = new Map(); const tu = /\/ToUnicode (\d+) 0 R/.exec(objs.get(fontRef) ?? '');
    const text = tu ? stream(objs.get(+tu[1]) ?? '') : '';
    for (const blk of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) map.set(parseInt(m[1], 16), hex(m[2]));
    for (const blk of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]*)\])/g)) {
        const [a, b] = [parseInt(m[1], 16), parseInt(m[2], 16)];
        if (m[3]) { const base = parseInt(m[3], 16); for (let c = a; c <= b; c++) map.set(c, hex((base + c - a).toString(16).padStart(m[3].length, '0'))); } else [...m[4].matchAll(/<([0-9a-fA-F]+)>/g)].forEach((x, k) => map.set(a + k, hex(x[1])));
      }
    }
    map.wide = /\/Subtype\s*\/Type0\b/.test(objs.get(fontRef) ?? '') ? 4 : 2; // Type0 一个字两个字节，Type3 一个字节
    cmaps.set(fontRef, map); return map;
  };
  const deref = (v) => { const r = /^\s*(\d+) 0 R/.exec(v); return r ? dictOf(objs.get(+r[1]) ?? '') : v; };
  const order = [];
  const walk = (n) => { const d = dictOf(objs.get(n) ?? ''); const kids = /\/Kids\s*\[([^\]]*)\]/.exec(d); if (kids) for (const k of kids[1].matchAll(/(\d+) 0 R/g)) walk(+k[1]); else if (/\/Type\s*\/Page\b/.test(d)) order.push(d); };
  for (const [n, body] of objs) if (/\/Type\s*\/Pages\b/.test(body) && !/\/Parent\b/.test(dictOf(body))) walk(n);
  return order.map((d) => {
    const res = deref((/\/Resources\s*(\d+ 0 R|<<[\s\S]*)/.exec(d) ?? [])[1] ?? '');
    const fontDict = deref((/\/Font\s*(\d+ 0 R|<<[^>]*>>)/.exec(res) ?? [])[1] ?? '');
    const fonts = new Map([...fontDict.matchAll(/\/(\w+)\s+(\d+) 0 R/g)].map((m) => [m[1], +m[2]]));
    const refs = /\/Contents\s*(?:(\d+) 0 R|\[([^\]]*)\])/.exec(d);
    const content = !refs ? '' : refs[1] ? stream(objs.get(+refs[1]) ?? '') : [...refs[2].matchAll(/(\d+) 0 R/g)].map((m) => stream(objs.get(+m[1]) ?? '')).join('\n');
    let map = new Map(); let out = '';
    for (const m of content.matchAll(/\/(\w+)\s+[\d.]+\s+Tf|<([0-9a-fA-F]+)>\s*Tj|\[((?:[^\]\\]|\\.)*)\]\s*TJ/g)) {
      if (m[1]) map = fonts.has(m[1]) ? cmapOf(fonts.get(m[1])) : new Map();
      else for (const h of (m[2] ? [m[2]] : [...m[3].matchAll(/<([0-9a-fA-F]+)>/g)].map((x) => x[1]))) for (let i = 0, w = map.wide ?? 4; i + w <= h.length; i += w) out += map.get(parseInt(h.slice(i, i + w), 16)) ?? '';
    }
    return out;
  });
}
/** 比字用：康熙部首等兼容字并回常用字，只留汉字、数字、字母。 */
const plain = (t) => t.normalize('NFKC').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');

/**
 * 这一页上有没有这几个字。Chromium 把「黄」「门」这类和部首同形的字写成部首的码位（⻩、⻔），plain() 并不回来、整个丢掉，
 * 所以少一两个字也算有：原样找不到时，去掉一个字、两个字再找（text、chunk 都先过 plain）。
 */
function near(text, chunk) {
  if (text.includes(chunk)) return true;
  const cs = [...chunk]; if (cs.length < 6) return false;
  for (let i = 0; i < cs.length; i++) for (let j = i; j < cs.length; j++) if (text.includes(cs.filter((_, k) => k !== i && k !== j).join(''))) return true;
  // 正文换成宋体后，「口」读出来是形近的部首（⼜、又）：只有这一个字认错算有，别的字照旧不许差（盲审六 x35m-19）
  return cs.includes('口') && new RegExp(cs.map((c) => (c === '口' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')).test(text);
}

module.exports = { pdfPages, plain, near };
if (require.main === module) pdfPages(require('fs').readFileSync(process.argv[2])).forEach((t, i) => console.log(`第 ${i + 1} 页（${t.length} 字）`, t.slice(0, 80), '…', t.slice(-60)));
