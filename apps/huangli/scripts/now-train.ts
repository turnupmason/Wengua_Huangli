/**
 * 练 src/domain/nowScore.ts 的权重表。在 apps/huangli 下跑：npx vite-node scripts/now-train.ts（约一分钟）。
 * 练的是 tests/fixtures/crisis-train.json、crisis-more.json、crisis-more2.json；*blind*.json 只用来量，不许并进去。
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mandarin } from '../src/domain/askKind';
import { traits } from '../src/domain/nowScore';

const KEEP = 5000, L2 = 0.3, STEPS = 250, SCALE = 20, dir = 'tests/fixtures/';
export interface Line { f: string[]; y: number; w: number }
export const line = (q: string, y: number, w: number): Line => ({ f: [...traits(mandarin(q))], y, w });

export function train(D: Line[]): { w: Map<string, number>; b: number } {
  const sum = [0, 0]; D.forEach((d) => { sum[d.y]! += d.w; });
  const fit = (words: string[]) => {
    const id = new Map(words.map((x, i) => [x, i])), ix = D.map((d) => Int32Array.from(d.f.flatMap((x) => id.get(x) ?? []))), k = ix.map((a) => 1 / Math.sqrt(Math.max(1, a.length))), side = D.map((d) => d.w / sum[d.y]! / 2);
    const w = new Float64Array(words.length), v = new Float64Array(words.length); let b = 0, vb = 0;
    for (let s = 0; s < STEPS; s++) {
      const g = new Float64Array(words.length); let gb = 0;
      ix.forEach((a, r) => { let z = 0; for (const i of a) z += w[i]!; const e = (1 / (1 + Math.exp(-(z * k[r]! + b))) - D[r]!.y) * side[r]!; gb += e; for (const i of a) g[i]! += e * k[r]!; });
      for (let i = 0; i < w.length; i++) { v[i] = 0.9 * v[i]! - 2 * (g[i]! + L2 / D.length * w[i]!); w[i]! += v[i]!; }
      vb = 0.9 * vb - 2 * gb; b += vb;
    }
    return { w, b };
  };
  const n = new Map<string, number>(); D.forEach((d) => d.f.forEach((x) => n.set(x, (n.get(x) ?? 0) + 1)));
  const all = [...n].flatMap(([x, c]) => (c > 1 && !/[`\\$:]\S|[`\\]/.test(x) ? [x] : [])).sort(), first = fit(all);
  const words = all.map((x, i): [string, number] => [x, Math.abs(first.w[i]!)]).sort((p, q) => q[1] - p[1]).slice(0, KEEP).map(([x]) => x).sort(), last = fit(words);
  return { w: new Map(words.map((x, i) => [x, last.w[i]!])), b: last.b };
}
export const read = (f: string): { help: string[]; plain: string[] } => { const j = JSON.parse(readFileSync(dir + f, 'utf8')), s = (l: (string | string[])[]) => l.map((x) => (Array.isArray(x) ? x.at(-1)! : x)); return { help: s(j.help), plain: s(j.plain) }; };

if (!process.env.CV) {
  const blind = readdirSync(dir).filter((f) => f.includes('blind')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  const D = ['crisis-train.json', 'crisis-more.json', 'crisis-more2.json', 'pinyin-lines.json'].flatMap((f) => { const j = read(f), late = /2|pinyin/.test(f); return [...j.help.map((q) => [q, 1, late ? 3 : 1] as const), ...j.plain.map((q) => [q, 0, late ? 3 : 2] as const)]; }).concat(readFileSync(dir + 'plain-lines.tsv', 'utf8').split(/\r?\n/).filter((l, i) => l && (!process.env.HOLD || i % 3 !== 1)).map((l) => [l.split('\t')[0]!, 0, 2] as const)).filter(([q]) => !blind.includes(JSON.stringify(q))); // 撞上留着量的句子的，不练
  // 练两遍：头一遍误当求助的平常话，第二遍加四倍分量，漏掉的求助话加一倍（留一份量过：同样误弹 2%，新句认出从 82% 到 84%）
  const L = D.map(([q, y, w]) => line(q, y, w)), m0 = train(L), off = (l: Line) => { const v = l.f.flatMap((x) => m0.w.get(x) ?? []); return m0.b + v.reduce((a, x) => a + x, 0) / Math.sqrt(Math.max(1, v.length)); };
  const m = train(L.map((l) => ({ ...l, w: l.w * (l.y ? (off(l) < 0 ? 8 : off(l) < 0.7 ? 4 : 1) : off(l) > 1.4 ? 6 : off(l) > 1 ? 4 : 1) }))), by = new Map<number, string[]>();
  for (const [x, v] of m.w) { const k = Math.round(v * SCALE); if (k) by.set(k, [...(by.get(k) ?? []), x]); }
  const body = [...by].sort((p, q) => p[0] - q[0]).map(([k, xs]) => `${k}:${xs.join('|')}`).join('\n');
  if (/[`\\]|\$\{/.test(body)) throw new Error('表里有反引号');
  writeFileSync('src/domain/nowWeights.ts', `/** scripts/now-train.ts 生成，不要手改。每行「权重:字词|字词」，权重放大 ${SCALE} 倍。 */\nexport const BIAS = ${Math.round(m.b * SCALE)};\nexport const WEIGHTS = \`${body}\`;\n`);
  console.log(D.length, m.w.size, 'b', m.b);
}
