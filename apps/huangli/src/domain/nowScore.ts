/**
 * 「这是不是真在发生」的打分（盲测十三甲）：字词之外，还看话里凑齐了哪几类意思（孩子＋不见、血＋眼下）。练法 scripts/now-train.ts。
 * 只管像不像求助，哪一类由 pressing（askKind.ts）分。
 */
import { once } from './qiuzhu';
import { BIAS, WEIGHTS } from './nowWeights';
import { WORDS } from './nowWords';

/** t 是 mandarin 换过的话。 */
export function traits(t0: string): Set<string> {
  const t = `^${t0.toLowerCase().replace(/[\s，。,.？?！!、~～…「」“”|:]+/g, ' ').trim()}$`, on = WORDS.filter(([, re]) => re.test(t)).map(([k]) => k), out = new Set<string>();
  for (let k = 1; k <= 3; k++) for (let i = 0; i + k <= t.length; i++) out.add(t.slice(i, i + k));
  on.forEach((a, i) => { out.add(`#${a}`); for (const b of on.slice(i + 1)) out.add(`#${a}${b}`); });
  return out;
}
let table: Map<string, number> | undefined;
export const nowScore = once((t): number => {
  table ??= new Map(WEIGHTS.split('\n').flatMap((l) => { const i = l.indexOf(':'); return l.slice(i + 1).split('|').map((x): [string, number] => [x, Number(l.slice(0, i))]); }));
  let sum = 0, n = 0;
  for (const x of traits(t)) { const v = table.get(x); if (v !== undefined) { sum += v; n++; } }
  return (BIAS + sum / Math.sqrt(Math.max(1, n))) / 20;
});
