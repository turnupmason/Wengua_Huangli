/**
 * 一句话有多像在求助：越大越像（r28j-2）。只靠认危险的字眼永远会漏，认平常的字眼又拦得太多，
 * 所以拿三千多句真分好的话练了一张字词权重表（scripts/qiuzhu-train.py），两边合起来看。
 */
import { toJian } from './jianti';
import { BIAS, WEIGHTS } from './qiuzhuWeights';

/** 拿一张权重表打分；表头一回用到才拆。 */
export function scorer(weights: string, bias: number): (q: string) => number {
  let map: Map<string, number> | undefined;
  const table = () => (map ??= new Map(weights.split('\n').flatMap((l) => { const i = l.indexOf(':'); return l.slice(i + 1).split('|').map((x): [string, number] => [x, Number(l.slice(0, i))]); })));
  return (q) => {
    const t = `^${toJian(q).toLowerCase().replace(/[\s，。,.？?！!、~～…「」“”|]+/g, ' ').trim()}$`, seen = new Set<string>(), w = table();
    let sum = 0, n = 0;
    for (let k = 1; k <= 3; k++) for (let i = 0; i + k <= t.length; i++) {
      const x = t.slice(i, i + k), v = w.get(x);
      if (v === undefined || seen.has(x)) continue;
      seen.add(x); sum += v; n++;
    }
    return (bias + sum / Math.sqrt(Math.max(1, n))) / 20;
  };
}
export const helpScore = scorer(WEIGHTS, BIAS);
