import { expected } from './gen.mjs';
import fs from 'fs';
const gn = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兑: 7, 艮: 8, 离: 9 };
export function parse() {
  const L = fs.readFileSync(new URL('./tr.txt', import.meta.url), 'utf8').split(/\r?\n/);
  let cur = null, blk = null, page = ''; const secs = [];
  for (const l of L) {
    if (!l.trim()) continue;
    if (l.startsWith('#')) { page = l.slice(1).trim(); continue; }
    if (l.startsWith('@@')) { const [p, y, j] = l.slice(2).trim().split(/\s+/); cur = secs.find(x => x.p === p && x.y === y && x.j === +j); blk = null; continue; }
    if (l.startsWith('@')) { const [a, b] = l.slice(1).split('|'); const [p, y, j, q] = a.trim().split(/\s+/); cur = { p, y, j: +j, q, jq: (b || '').trim(), page, blocks: {}, order: [] }; secs.push(cur); continue; }
    let toks;
    if (l.startsWith('+')) toks = l.slice(1).trim().split(/\s+/);
    else { const m = l.match(/^(甲.)(\d):\s*(.*)$/); if (!m) throw new Error('bad line ' + l); blk = m[1]; if (!cur.blocks[blk]) { cur.blocks[blk] = { fp: +m[2], hrs: [] }; cur.order.push(blk); } toks = m[3].split(/\s+/).filter(Boolean); }
    for (const t of toks) { const [h, note] = t.split('!'); cur.blocks[blk].hrs.push({ gz: h.slice(0, 2), door: h.slice(2), note: note || '', page }); }
  }
  return secs;
}
if (process.argv[1].endsWith('diff.mjs')) for (const s of parse()) {
  const e = expected(gn[s.p], s.y === '阳', s.j); const msgs = [];
  if (e.qi !== s.q) msgs.push(`奇 ${s.q}≠${e.qi}`);
  for (const b of e.out) {
    const got = s.blocks[b.fu];
    if (!got) { msgs.push(`${b.fu} 缺块`); continue; }
    if (got.fp !== b.fp) msgs.push(`${b.fu} 符头宫 ${got.fp}≠${b.fp}`);
    const gm = new Map(got.hrs.map(h => [h.gz, h.door])), xm = new Map(b.hrs.map(h => [h.slice(0, 2), h.slice(2)]));
    for (const [k, v] of xm) if (!gm.has(k)) msgs.push(`${b.fu}: 书缺 ${k}${v}`); else if (gm.get(k) !== v) msgs.push(`${b.fu}: ${k} 书${gm.get(k)} 算${v}`);
    for (const [k, v] of gm) if (!xm.has(k)) msgs.push(`${b.fu}: 书多 ${k}${v}`);
  }
  console.log(`${s.p}${s.y}${s.j}: ${msgs.length ? '\n  ' + msgs.join('\n  ') : 'OK'}`);
}
