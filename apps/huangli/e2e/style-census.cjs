/**
 * 全站样子点名：每一屏看得见的按钮、输入框、标题、卡片、小标签，各记圆角、高、字号、粗细、边框、底色，合起来数一数。
 * 同一种东西只该有几种样子；只在一两屏出现的那几种，多半是哪一页自己写的。
 * node e2e/style-census.cjs <地址> [页名含,…]　RESULTS=1 连结果页；JOBS 同时开几页（默认 4）；MIN 出现在几屏以下算少见（默认 3）。
 */
const { webkit } = require('playwright'); const { STATES, open } = require('./screens.cjs');
const [,, BASE, names = 'all'] = process.argv; const R = process.env.RESULTS ? require('./result-audit.cjs') : null, MIN = +(process.env.MIN || 3);
const measure = () => { const out = [], hex = (c) => { const m = c.match(/[\d.]+/g); return !m || m[3] === '0' ? '无' : '#' + m.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('') + (m[3] ? `/${m[3]}` : ''); };
  const kind = (e, c) => { const t = e.tagName; if (/^(INPUT|SELECT|TEXTAREA)$/.test(t)) return /checkbox|radio/.test(e.type) ? '勾选' : '输入框'; if (/^H[1-4]$/.test(t)) return '标题'; const box = hex(c.backgroundColor) !== '无' || (parseFloat(c.borderTopWidth) && hex(c.borderTopColor) !== '无');
    if (/^(BUTTON|A|SUMMARY)$/.test(t)) return box ? '按钮' : '字钮'; if (!box) return ''; const b = e.getBoundingClientRect(); return b.width > 260 && b.height > 60 ? '卡片' : b.height < 34 && e.innerText?.trim().length < 12 && !e.querySelector('button, a') ? '小标签' : ''; };
  for (const e of document.querySelectorAll('.app *')) { if (!e.checkVisibility() || e.closest('svg')) continue; const c = getComputedStyle(e), k = kind(e, c); if (!k) continue; const b = e.getBoundingClientRect(); if (b.width < 6 || b.height < 6) continue; const one = b.height < parseFloat(c.lineHeight || 20) * 1.7 + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom) + 4;
    const f = `${parseFloat(c.fontSize).toFixed(1).replace('.0', '')}/${c.fontWeight}${/Wengua/.test(c.fontFamily) ? '宋' : ''}`, bd = parseFloat(c.borderTopWidth) ? `${c.borderTopWidth.replace('px', '')} ${c.borderTopStyle === 'solid' ? '' : c.borderTopStyle + ' '}${hex(c.borderTopColor)}` : parseFloat(c.borderBottomWidth) ? `下${hex(c.borderBottomColor)}` : '无框';
    const v = k === '标题' ? `${f} ${hex(c.color)}` : k === '字钮' ? `${f} ${hex(c.color)} ${/underline/.test(c.textDecorationLine) ? '下划线' : ''}` : k === '卡片' ? `角${c.borderTopLeftRadius} ${bd} 底${hex(c.backgroundColor)} 内${c.paddingTop.replace('px', '')},${c.paddingLeft.replace('px', '')}` : `角${c.borderTopLeftRadius} 高${one && k !== '小标签' ? Math.round(b.height) : '—'} ${f} ${hex(c.color)} ${bd} 底${hex(c.backgroundColor)}`;
    out.push([k, v, `${e.tagName.toLowerCase()}.${String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.')}「${(e.innerText || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 10)}」`]); }
  return out; };
module.exports = { measure };
if (require.main === module) (async () => { const b = await webkit.launch(), all = {};
  const queue = [...STATES, ...(R ? R.cases.map((c) => ({ ...c, ls: R.J(c.ls), at: c.at ?? '2026-12-24T10:05' })) : [])].filter((s) => names === 'all' || names.split(',').some((n) => s.name.includes(n)));
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { for (let st; (st = queue.shift());) { const o = await open(b, BASE, st).catch(() => null); if (!o) { console.log(`打不开：${st.name}`); continue; }
    if (st.run) await st.run(o.page, R).then(() => R.settle(o.page)).catch(() => {}); for (const [k, v, who] of await o.page.evaluate(measure).catch(() => [])) { const x = ((all[k] ??= {})[v] ??= { n: 0, p: new Set(), who: new Map() }); x.n++; x.p.add(st.name); x.who.set(who, st.name); } await o.ctx.close(); } }));
  await b.close(); for (const [k, m] of Object.entries(all)) { const l = Object.entries(m).sort((a, z) => z[1].p.size - a[1].p.size); console.log(`\n== ${k}：${l.length} 种`); for (const [v, x] of l) console.log(`${String(x.p.size).padStart(3)} 屏 ${String(x.n).padStart(4)} 处　${v}　${[...x.who].slice(0, x.p.size < MIN ? 3 : 1).map(([w, p]) => `${w}@${p}`).join('　')}`); } })();
