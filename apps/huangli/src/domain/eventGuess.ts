/**
 * 一句话最像哪件事（第十轮盲测：逐句补词补不完）。拿四千多句分好的话练了一张字词权重表（scripts/train-event-guess.ts），
 * 词认不出、认岔了的时候由它定；做法同 qiuzhuScore.ts。
 */
import { read } from './askSpan';
import { CLASSES, GUESS } from './eventGuessWeights';

/** 去掉时间、条件、问法，只剩事 */
export const bodyOf = (q: string, today: string): string => read(q, today).cut.toLowerCase().replace(/哪[天日几]|什么时候|几号|好不好|行不行|合适|适合|我想|想要|打算|准备|日子|可以|能不能/g, '，').replace(/[，。、？?！!；;:：|`$\\\s]+/g, '，');
/** 单字、连着两个字、隔一个字的两个字；带上从哪儿起 */
export function feats(s: string): Map<string, number> {
  const out = new Map<string, number>(), c = [...s], add = (k: string, i: number) => { if (!out.has(k)) out.set(k, i); };
  c.forEach((a, i) => { if (a === '，') return; add(a, i); if (c[i + 1] && c[i + 1] !== '，') add(a + c[i + 1], i); if (c[i + 2] && c[i + 2] !== '，') add(`${a}_${c[i + 2]}`, i); });
  return out;
}
let table: Map<string, [number, number][]> | undefined;
const load = () => { if (table) return table; table = new Map(); GUESS.split('\n').forEach((l, k) => l.split(' ').forEach((g) => { const i = g.indexOf(':'), v = Number(g.slice(0, i)); for (const f of g.slice(i + 1).split('|')) { const a = table!.get(f); if (a) a.push([k, v]); else table!.set(f, [[k, v]]); } })); return table; };
export interface Guess { id: string; /** 比第二像的多几分 */ lead: number; score: number; /** 凭话里哪几个字 */ w: string; /** 哪件比「平常小事」多几分 */ over: (id: string) => number }
export function guess(q: string, today: string): Guess | null {
  const t = load(), body = bodyOf(q, today), fs = feats(body), sum = CLASSES.map(() => 0);
  for (const f of fs.keys()) for (const [k, v] of t.get(f) ?? []) sum[k] += v;
  const rank = sum.map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]), [top, second] = rank;
  if (!(top[0] > 0)) return null;
  // 最要紧的那两个字，连着往两边把也算数的字带上
  const pull = [...fs].map(([f, i]) => ({ f, i, v: t.get(f)?.find(([k]) => k === top[1])?.[1] ?? 0 })).filter((x) => x.f.length === 2 && x.v > 0).sort((a, b) => b.v - a.v);
  let a = pull[0]?.i ?? -1, b = a + 2; const c = [...body];
  for (let go = a >= 0; go && b - a < 6;) { go = false; if (pull.some((x) => x.i === a - 1)) { a--; go = true; } if (pull.some((x) => x.i + 2 === b + 1)) { b++; go = true; } }
  return { id: CLASSES[top[1]], lead: (top[0] - second[0]) / 10, score: top[0] / 10, w: a < 0 ? '' : c.slice(a, b).join(''), over: (id) => ((sum[CLASSES.indexOf(id)] ?? -99) - (sum[CLASSES.indexOf('none')] ?? 0)) / 10 };
}
