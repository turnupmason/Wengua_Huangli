// B078 卷八以外 8 份机读表生成同名 .txt 人读版（S4）。AI 编写；创始人 2026-12-06 授权默认审定。
// 用法：node make-txt.mjs   读 docs/sources/data/B078-j*.json，写同名 .txt（每表：题、书页、列名、逐行、注、存疑与核定）
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const data = join(dirname(fileURLToPath(import.meta.url)), '../../data');
let tables = 0, rows = 0;
for (const f of readdirSync(data).filter((x) => /^B078-j.*\.json$/.test(x)).sort()) {
  const j = JSON.parse(readFileSync(join(data, f), 'utf8'));
  const out = [`# ${j.source}`, '# 人读版，由 docs/sources/scripts/B078-永吉通书/make-txt.mjs 从同名 JSON 生成；格内照原印，疑误核定见各表「核定」行与 docs/sources/books/B078/yiwu.md', ''];
  for (const c of j.coverage ?? []) out.push(`# 覆盖：卷${c.juan} 书页 ${c.book}（PDF ${c.pdf}）${c.status}`);
  for (const t of j.tables) {
    tables++;
    out.push('', `## ${t.id}｜${t.title}｜卷${t.juan} 书页 ${t.book}（PDF ${t.pdf}）`, (t.columns ?? []).join('\t'));
    for (const r of t.rows ?? []) { rows++; out.push(r.map((x) => String(x)).join('\t')); }
    for (const nt of t.notes ?? []) out.push(`# 注：${nt}`);
    (t.doubt ?? []).forEach((d, i) => { out.push(`# 存疑：${d}`); const y = t.yiwu?.[i]; if (y) out.push(`#   核定（J${String(y.n).padStart(3, '0')}，${y.类}）：${y.结论}`); });
  }
  writeFileSync(join(data, f.replace(/\.json$/, '.txt')), out.join('\n') + '\n');
}
console.log(`写 .txt：${tables} 表，${rows} 行`);
