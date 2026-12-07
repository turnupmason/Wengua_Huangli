// node merge_b066.mjs zhuji|erdun OUT frag1 frag2 ...
import { readFileSync, writeFileSync } from 'node:fs';
const [kind, out, ...fs] = process.argv.slice(2);
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const idx = (gz) => (6 * G.indexOf(gz[0]) - 5 * Z.indexOf(gz[1]) + 60) % 60;
const parts = [], items = [];
for (const f of fs) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  const { days, charts, ...meta } = j;
  parts.push(meta);
  items.push(...(kind === 'zhuji' ? days : charts));
}
const key = (x) => (kind === 'erdun' ? (x.dun === '阳' ? 0 : 100) : 0) + idx(x.day.replace('巳', (x.day[0] && G.includes(x.day[0])) ? '巳' : '巳'));
items.sort((a, b) => key(a) - key(b));
const res = {
  source: kind === 'zhuji'
    ? 'B066《诹吉便览》六十甲子逐日页（PDF 7–128，逐页看图逐格照录；AI 整理，未经人工审定）'
    : 'B066《八门九星阴阳二遁》冬至后阳遁、夏至后阴遁逐日图（PDF 168–232，逐页看图逐格照录；AI 整理，未经人工审定）',
  format: '见 B066-check.mjs 文件头；自检：node docs/sources/data/B066-check.mjs',
  parts,
  [kind === 'zhuji' ? 'days' : 'charts']: items,
};
writeFileSync(out, JSON.stringify(res, null, 1) + '\n');
console.log(out, items.length);
