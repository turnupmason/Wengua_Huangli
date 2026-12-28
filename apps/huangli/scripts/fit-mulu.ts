/**
 * 典籍搜索「有几分把握」那几个数（src/domain/muluFind.ts 的 WEIGHT）怎么来的：
 * tests/fixtures/mulu-asks.tsv 是没看过代码的人写的问话，每句后面是答到了的那几条答话的头十六个字；
 * 「?」开头的是还没人标的，不算进去；句子前头有「~」的，题目是照着那些句子补的，分数偏高，只当三成。拿它做逻辑回归。留一成轮着验，印直接答几成、答错几成、三条里一条都不对的几成。
 * 跑法：npx vite-node scripts/fit-mulu.ts（改了答话、加了题以后重跑，把末行贴回 WEIGHT）
 */
import { readFileSync } from 'node:fs';
import { BOOKS } from '../src/domain/dianjiBooks';
import { goOf } from '../src/domain/muluAsk';
import { cands, SURE } from '../src/domain/muluFind';
import { baseAns } from '../src/ui/dianji/DianjiBook';

const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as never, NOW = new Date('2026-12-28T10:00:00');
const memo = new Map<string, ReturnType<typeof baseAns>>(), ask = (q: string) => (memo.has(q) ? memo.get(q)! : (memo.set(q, baseAns(q, ALL, NOW)), memo.get(q)!));
const rows = readFileSync('tests/fixtures/mulu-asks.tsv', 'utf8').trim().split(/\r?\n/).map((l) => { const [q, ...ok] = l.split('\t'); const s = q.replace('~', ''); return cands(s, ask(s), NOW, goOf).map((c) => { const h = c.say.say.slice(0, 16); return { f: c.f, off: c.off, row: !!c.row, k: q === s ? 1 : 0.3, y: ok.includes(`?${h}`) ? -1 : Number(ok.includes(h)) }; }); });
const dot = (f: number[], w: number[]) => f.reduce((s, v, i) => s + v * w[i], 0), sig = (x: number) => 1 / (1 + Math.exp(-x));
/** 牛顿法，罚一点大的数 */
function fit(all: { f: number[]; y: number; k: number }[]): number[] {
  const d = all.filter((x) => x.y >= 0), n = d[0].f.length, w = Array<number>(n).fill(0);
  for (let t = 0; t < 20; t++) {
    const A = w.map((v, i) => [...w.map((_, j) => (i === j ? 3 : 0)), 3 * v]);
    for (const { f, y, k } of d) { const p = sig(dot(f, w)); for (let i = 0; i < n; i++) if (f[i]) { A[i][n] += k * (p - y) * f[i]; for (let j = 0; j < n; j++) A[i][j] += k * p * (1 - p) * f[i] * f[j]; } }
    for (let i = 0; i < n; i++) { const p = A[i][i]; for (let j = i; j <= n; j++) A[i][j] /= p; for (let k = 0; k < n; k++) if (k !== i && A[k][i]) { const m = A[k][i]; for (let j = i; j <= n; j++) A[k][j] -= m * A[i][j]; } }
    for (let i = 0; i < n; i++) w[i] -= A[i][n];
  }
  return w;
}
let all = 0, said = 0, wrong = 0, none = 0;
for (let k = 0; k < 10; k++) {
  const w = fit(rows.filter((_, i) => i % 10 !== k).flat());
  for (const r of rows.filter((_, i) => i % 10 === k)) { const c = r.map((x) => ({ ...x, p: sig(dot(x.f, w)) })).sort((a, b) => b.p - a.p); if (r[0]?.k !== 1) continue; all++; if (c[0]?.p > SURE && !c[0].off) { said++; if (!c[0].y) wrong++; } else if (!c.filter((x) => x.row).slice(0, 3).some((x) => x.y > 0)) none++; }
}
console.log(`${rows.length} 句，没带「~」的 ${all} 句：直接答 ${said}，答错 ${wrong}，三条里没有对的 ${none}`);
console.log(JSON.stringify(fit(rows.flat()).map((x) => Math.round(x * 100) / 100)));
