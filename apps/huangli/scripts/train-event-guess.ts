/** 练「这句最像哪件事」的权重表：npx vite-node scripts/train-event-guess.ts。句子在 tests/fixtures/heard-lines.tsv 和 plain-lines.tsv（说法<Tab>事项，逗号隔开几件都算对；none＝不挑日子的小事）。 */
import fs from 'node:fs';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { bodyOf, feats } from '../src/domain/eventGuess';
import { searchEvents, vocabulary } from '../src/domain/eventSearch';
const today = '2026-12-27', now = new Date(`${today}T12:00:00`), ids = new Set<string>([...EVENT_LIST.map((e) => e.id as string), 'none']);
const [src = 'tests/fixtures/heard-lines.tsv,tests/fixtures/plain-lines.tsv', out = 'src/domain/eventGuessWeights.ts'] = process.argv.slice(2);
const lines = src.split(',').map((f) => fs.readFileSync(f, 'utf8')).join('\n').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')).map(([q, e]) => ({ q, e: e.split(',').filter((x) => ids.has(x)) }));
const words = vocabulary().map((q) => { const r = searchEvents(q, now); return { q, e: r.none ? [] : r.hits.slice(0, 2).map((h) => h.id as string) }; });
// 人、地方、口气哪件事都搭得上：每句大事随手套一样再练一遍，免得「跟老公一起」「钱也够了」偏到平常小事那边
const PRE = '跟媳妇|跟老公|我女儿|跟我妈|和对象一起|陪老人家|带着孩子|帮朋友|帮我弟|同事喊我|朋友约我|老板让我|家里人叫我|我自己|打算在家|在公司|在小区|在县城|在乡下|在老家|在店里|在海边|在外面|到城里|准备|想着|终于要|一直想|老早就想|趁放假|趁有空|趁便宜|请师傅|找人|师傅讲|请了假|周末有空'.split('|');
const POST = '，钱也够了|，钱都备好了|，家里都说好|，爸妈也答应了|，老人点头了|，孩子也在|，孩子放学|，大家都来|，朋友也来|，正好有空|，正好放假|，离家近|，就在学校旁边|，在商场那边|，医院对面那家|，东西都齐了|，不着急|，越快越好|，图个吉利|，求个顺利'.split('|');
const framed = [...lines, ...words].filter((x) => x.e.length && x.e[0] !== 'none').flatMap((x, i) => [{ q: PRE[i % PRE.length] + x.q, e: x.e }, { q: x.q + POST[i % POST.length], e: x.e }]);
const prep = (xs: typeof lines) => xs.filter((x) => x.e.length).map((x) => ({ f: [...feats(bodyOf(x.q, today)).keys()], e: x.e })), plainRows = prep([...lines, ...words]), rows = [...plainRows, ...prep(framed)];
// 只见过一两回的字词不要：表小一半，按没见过的句子量反而更准（留一批没练的量过：最像的那件对九成三）
const seen = new Map<string, number>(); for (const x of plainRows) for (const f of x.f) seen.set(f, (seen.get(f) ?? 0) + 1); for (const x of rows) x.f = x.f.filter((f) => (seen.get(f) ?? 0) > 2);
const C = [...new Set(rows.flatMap((x) => x.e))].sort(), K = C.length, W = new Map<string, Float64Array>(), A = new Map<string, Float64Array>();
const of = (m: typeof W, f: string) => { let v = m.get(f); if (!v) m.set(f, v = new Float64Array(K)); return v; };
let t = 0, seed = 1;
const shuffle = () => { for (let i = rows.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) % 2147483648; const j = seed % (i + 1); [rows[i], rows[j]] = [rows[j], rows[i]]; } };
for (let round = 0; round < 6; round++) { shuffle(); for (const x of rows) {
  t++; const s = new Float64Array(K); for (const f of x.f) { const v = W.get(f); if (v) for (let i = 0; i < K; i++) s[i] += v[i]; }
  let g = -1, b = -1; for (let i = 0; i < K; i++) if (x.e.includes(C[i])) { if (g < 0 || s[i] > s[g]) g = i; } else if (b < 0 || s[i] > s[b]) b = i;
  if (s[g] <= s[b] + 4) for (const f of x.f) { of(W, f)[g]++; of(W, f)[b]--; of(A, f)[g] += t; of(A, f)[b] -= t; }
} }
const by = C.map(() => new Map<number, string[]>());
for (const [f, v] of W) v.forEach((x, k) => { const n = Math.round((x - of(A, f)[k] / t) * 10); if (Math.abs(n) > 14) { const m = by[k]; m.set(n, [...(m.get(n) ?? []), f]); } });
fs.writeFileSync(out, `/** scripts/train-event-guess.ts 生成，不要手改。一行一件事，「权重:字词|字词」，权重放大 10 倍；「搬_家」是隔一个字。 */\nexport const CLASSES = '${C.join(' ')}'.split(' ');\nexport const GUESS = \`${by.map((m) => [...m].sort((a, b) => b[0] - a[0]).map(([n, fs]) => `${n}:${fs.sort().join('|')}`).join(' ')).join('\n').replace(/[`$\\]/g, '\\$&')}\`;\n`);
console.log(rows.length, '句', K, '类', W.size, '个字词', fs.statSync(out).size, '字节');
