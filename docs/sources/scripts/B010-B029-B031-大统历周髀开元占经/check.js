// Per-section self-check: rows vs 曰 count in source; emits coverage table rows.
const fs = require('fs');
const [,, outPath, srcPath] = process.argv;
const out = fs.readFileSync(outPath, 'utf8').split(/\r?\n/);
const src = fs.readFileSync(srcPath, 'utf8').split(/\r?\n/);
const vols = { '卷六': '六', '卷七': '七', '卷八': '八', '卷九': '九', '卷十': '十' };
let vol = '', secs = [], cur = null;
for (const l of out) {
  let m;
  if ((m = l.match(/^## (卷.)　/))) vol = vols[m[1]] || m[1];
  else if ((m = l.match(/^### (.+)（全文行 (\d+)–(\d+)）/))) {
    cur = { vol, name: m[1], a: +m[2], b: +m[3], rows: 0, doubt: 0 };
    secs.push(cur);
  } else if (cur && /^\| \d+ \|/.test(l)) {
    cur.rows++;
    cur.doubt += (l.match(/存疑/g) || []).length;
  }
}
let tot = { rows: 0, doubt: 0 };
const table = [], report = [];
for (const s of secs) {
  const text = src.slice(s.a - 221 - 1, s.b - 221).join('');
  const yue = (text.match(/曰/g) || []).length;
  const sub = (text.match(/(一|名|命|对|又)曰/g) || []).length; // compound uses
  const heads = yue - (text.match(/(一|名|命)曰/g) || []).length; // likely entry heads
  tot.rows += s.rows; tot.doubt += s.doubt;
  table.push(`| ${s.vol} | ${s.name} | ${s.a}–${s.b} | ${s.rows} | 已录${s.doubt ? '；存疑 ' + s.doubt + ' 处' : ''} |`);
  report.push(`${s.vol}\t${s.name}\t曰=${yue}\t条首曰≈${heads}\t行=${s.rows}\t${s.rows < heads ? '<<< 少于条首' : ''}`);
}
console.log(table.join('\n'));
console.log('\nTOTAL rows', tot.rows, 'doubt', tot.doubt, 'sections', secs.length);
console.log(report.join('\n'));
