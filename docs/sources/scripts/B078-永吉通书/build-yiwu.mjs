// B078 疑误逐条核定：把 yiwu-j.tsv（卷八以外 501 条）写进各表 yiwu 字段，并连同 yiwu-ba.tsv（卷八）生成 docs/sources/books/B078/yiwu.md
// AI 编写；创始人 2026-12-06 授权默认审定。用法：node build-yiwu.mjs   （可重复运行）
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const data = join(here, '../../data'), book = join(here, '../../books/B078');
const CLS = { T: '据他书改作', B: '据本书他处改作', F: '据本书推法改作', P: '两说并存', W: '无从核定', N: '原印不误／读法说明' };
const SEEN = '（看过：B007《协纪》月表与卷三十二至三十六、B008《星历考原》、B013《鳌头》卷三至卷七、B015《董公》、B050《剋择讲义》第六至九期机读数据，无可定之文）';
const tsv = (f) => readFileSync(join(here, f), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'));
const dec = new Map(tsv('yiwu-j.tsv').map(([n, id, c, t]) => [Number(n), { id, c, t }]));
const files = readdirSync(data).filter((f) => /^B078-j.*\.json$/.test(f)).sort();
let n = 0, err = 0; const rows = [], count = {};
for (const f of files) {
  const raw = readFileSync(join(data, f), 'utf8'), j = JSON.parse(raw);
  for (const t of j.tables) {
    if (!t.doubt?.length) { delete t.yiwu; continue; }
    t.yiwu = t.doubt.map((d) => {
      const k = ++n, x = dec.get(k);
      if (!x || x.id !== t.id || !CLS[x.c]) { err++; console.log(`ERR 第 ${k} 条：表 ${t.id}，决定表为 ${x?.id}/${x?.c}`); return null; }
      let text = x.t;
      if (t.id === 'j14-dingju') text = d.includes('原书未列') ? '按本书推法（书页 499 立例，中五寄坤）复算可得，原书未印，补出供参考。' : '按本书推法（书页 499 立例，中五寄坤）复算改读；原印存录。';
      if (x.c === 'W' && !text.includes('看过')) text += SEEN;
      count[x.c] = (count[x.c] ?? 0) + 1;
      rows.push([`J${String(k).padStart(3, '0')}`, `${f.replace('.json', '')} ${t.id}`, t.book, d, x.c, text]);
      return { n: k, 类: CLS[x.c], 结论: text };
    });
  }
  writeFileSync(join(data, f), JSON.stringify(j, null, 1) + (raw.endsWith('\n') ? '\n' : ''));
}
if (n !== dec.size) { err++; console.log(`ERR doubt ${n} 条，决定表 ${dec.size} 条`); }
const ba = tsv('yiwu-ba.tsv'), cb = {};
for (const r of ba) { if (!CLS[r[4]]) { err++; console.log('ERR 卷八', r[0]); } cb[r[4]] = (cb[r[4]] ?? 0) + 1; if (r[4] === 'W' && !r[5].includes('看过')) r[5] += SEEN; }
const cell = (s) => String(s).replace(/\|/g, '／').replace(/\r?\n/g, ' ');
const stat = (c) => Object.entries(CLS).map(([k, v]) => `${v} ${c[k] ?? 0}`).join('，');
const md = [
  '# B078《永吉通书》疑误逐条核定（S6）', '',
  '> 2026-12-14 整理；AI 录入整理，创始人 2026-12-06 授权默认审定。由 `docs/sources/scripts/B078-永吉通书/build-yiwu.mjs` 从 `yiwu-j.tsv`、`yiwu-ba.tsv` 生成，勿手改。',
  '> 「改作」只定读法：卷八以外各表 `rows` 仍照原印，结论写在各表 `yiwu` 字段（与 `doubt` 逐条对应）；卷八 24 山表凡「数据处理＝改」者已由 `fix-24shan.mjs` 改正。W（无从核定）各条均列已看过的书。',
  '',
  `## 一、统计`, '',
  `- 卷八以外（8 个 JSON 的 doubt）：${n} 条——${stat(count)}。`,
  `- 卷八（24 山表原存疑与旧注 27 条＋本次复核新发现 ${ba.length - 27} 条）：${ba.length} 条——${stat(cb)}；其中改数据 ${ba.filter((r) => r[6] === '改').length} 条。`,
  '- 不留「照录待核」：凡原书印误且无从核定者，写明疑作何字与看过的书；照原印的格在机读数据里不动。', '',
  '## 二、卷八（书页 183–324）', '',
  '| 编号 | 位置 | 书页 | 原存疑或发现 | 结论类 | 结论 | 数据 |', '|---|---|---|---|---|---|---|',
  ...ba.map((r) => `| ${r[0]} | ${cell(r[1])} | ${r[2]} | ${cell(r[3])} | ${CLS[r[4]]} | ${cell(r[5])} | ${r[6]} |`), '',
  '## 三、卷八以外（书页 1–182、325–548）', '',
  '| 编号 | 文件 表 | 书页 | 原存疑（doubt） | 结论类 | 结论 |', '|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r[0]} | ${cell(r[1])} | ${r[2]} | ${cell(r[3])} | ${CLS[r[4]]} | ${cell(r[5])} |`), '',
];
mkdirSync(book, { recursive: true });
writeFileSync(join(book, 'yiwu.md'), md.join('\n'));
console.log(`卷八以外 ${n} 条（${stat(count)}）；卷八 ${ba.length} 条（${stat(cb)}）；ERR ${err}`);
process.exitCode = err ? 1 : 0;
