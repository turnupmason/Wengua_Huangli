import fs from 'fs';
const [src, out] = process.argv.slice(2);
const tables = fs.readFileSync(src, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const problems = [];
const ids = new Set();
for (const t of tables) {
  if (ids.has(t.id)) problems.push(`dup id ${t.id}`); ids.add(t.id);
  t.rows.forEach((r, i) => { if (r.length !== t.columns.length) problems.push(`${t.id} row ${i} has ${r.length} cells, want ${t.columns.length}`); });
  const monthRows = t.rows.filter(r => /^(正|二|三|四|五|六|七|八|九|十|十一|十二)月$/.test(r[0]));
  if (monthRows.length && monthRows.length !== 12) problems.push(`${t.id}: ${monthRows.length} month rows`);
  for (const r of t.rows) for (const c of r) for (const m of c.matchAll(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g)) {
    if (G.indexOf(m[0][0]) % 2 !== Z.indexOf(m[0][1]) % 2) problems.push(`${t.id}: illegal ${m[0]} in "${c}"`);
  }
}
const doc = {
  source: 'B078《崇正辟谬永吉通书》卷十后半（入宅归火至收割蜂蜜）（AI 整理，未经人工审定；逐页看图照录）',
  coverage: [{ juan: '十', book: '380（下半）–416', pdf: '191R（下半）–209R', status: '表格逐格录入完；文字概括完。书页 380 上半造门曲尺属前段，不录；书页 417 起为卷十一，不在本段' }],
  tables,
};
fs.writeFileSync(out, JSON.stringify(doc, null, 1) + '\n');
console.log(tables.length, 'tables'); console.log(problems.join('\n') || 'no problems');
