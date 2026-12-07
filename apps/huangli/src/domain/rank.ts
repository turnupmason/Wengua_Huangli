/**
 * 本月最吉、最凶的日子（创始人 2026-12-06：「人们肯定选一个最吉的日子，相同逻辑做凶」）。
 * 只给已按《玉匣记》判好的日子排先后，不改任何判定；规则写在页面上，标明是本 App 的排法。
 * 最吉（宜办的日子里）：① 别书对本事所忌的留意（往亡、归忌等）少者先——几部古书都忌的日子不该排第一；② 上吉先于吉；③ 没有黑道日者先；④ 宜的理由多者先；仍相同则并列。
 * 最凶（不宜的日子里）：① 实犯的忌（不算「不在吉日表」）多者先；② 再看是否也不在吉日表；仍相同则并列。
 */
import type { AlmanacJudgedData } from './almanacShared';

const isHeidao = (c: string) => c.startsWith('黑道日');
const notListed = (j: string) => j.includes('不在《');

const bestKey = (d: AlmanacJudgedData) => [-d.cautions.filter((c) => !isHeidao(c)).length, d.level === '上吉' ? 1 : 0, d.cautions.some(isHeidao) ? 0 : 1, d.reasons.length];
const worstKey = (d: AlmanacJudgedData) => [d.ji.filter((j) => !notListed(j)).length, d.ji.some(notListed) ? 1 : 0];

function top(days: AlmanacJudgedData[], key: (d: AlmanacJudgedData) => number[]): AlmanacJudgedData[] {
  let best: AlmanacJudgedData[] = [];
  let bk: number[] | null = null;
  for (const d of days) {
    const k = key(d);
    const cmp = bk ? k.findIndex((x, i) => x !== bk![i]) : -1;
    if (!bk || (cmp >= 0 && k[cmp] > bk[cmp])) [best, bk] = [[d], k];
    else if (cmp === -1) best.push(d);
  }
  return best;
}

/** 为什么最吉：等级、宜的理由、留意了什么。 */
export function bestWhy(d: AlmanacJudgedData): string {
  const serious = d.cautions.filter((c) => !isHeidao(c)).map((c) => c.split('：')[0]);
  const hei = d.cautions.some(isHeidao);
  const keep = serious.length ? `留意${serious.join('、')}` : hei ? '没有别书所忌，只需留意黑道日' : '没有需要留意的';
  return `${d.level}；${d.reasons.join('；') || `${d.jianchu}日`}；${keep}`;
}
/** 为什么最凶：实犯的忌。 */
export function worstWhy(d: AlmanacJudgedData): string {
  const real = d.ji.filter((j) => !notListed(j));
  const out = d.ji.filter(notListed);
  return `犯${real.length ? real.join('；') : '无专忌'}${out.length ? `；且${out.join('；')}` : ''}`;
}

/** 为什么不是最吉：排在后面的几天，各说输在哪一条。 */
function runnersUp(good: AlmanacJudgedData[], best: AlmanacJudgedData[]): { date: string; why: string }[] {
  if (!best.length) return [];
  const bk = bestKey(best[0]);
  const cmp = (a: number[], b: number[]) => { const i = a.findIndex((x, j) => x !== b[j]); return i < 0 ? 0 : b[i] - a[i]; };
  return good
    .filter((d) => !best.includes(d))
    // 先解释没排上的上吉日（最常被问「为什么不是它」），再按排名
    .sort((a, b) => (b.level === '上吉' ? 1 : 0) - (a.level === '上吉' ? 1 : 0) || cmp(bestKey(a), bestKey(b)))
    .slice(0, 3)
    .map((d) => {
      const k = bestKey(d);
      const i = k.findIndex((x, j) => x !== bk[j]);
      const serious = d.cautions.filter((c) => !isHeidao(c)).map((c) => c.split('：')[0]);
      const why = i === 0 ? `有${serious.join('、')}（别的古书对这件事所忌）` : i === 1 ? '只是吉，不是上吉' : i === 2 ? '是黑道日' : `宜的理由少一些（${d.reasons.length} 条）`;
      return { date: d.date, why };
    });
}

export function rankMonth(days: AlmanacJudgedData[]): { best: AlmanacJudgedData[]; worst: AlmanacJudgedData[]; behind: { date: string; why: string }[] } {
  const good = days.filter((d) => d.level !== '忌');
  const bad = days.filter((d) => d.level === '忌');
  const best = good.length ? top(good, bestKey) : [];
  return { best, worst: bad.length ? top(bad, worstKey) : [], behind: runnersUp(good, best) };
}

export const RANK_RULE = [
  '这是本 App 在《玉匣记》判定的基础上排的先后，不是古书原话，也不改任何一天的判定。',
  '最吉：先看留意事项，别的古书对这件事所忌的（如往亡、归忌）越少越好——几部古书都忌的日子，即使《玉匣记》是上吉也不排第一；再看等级，上吉先于吉；再看是不是黑道日；再看宜的理由多少。仍分不出就并列。',
  '最凶：实犯的忌（如月破、月忌、杨公忌、九星凶星）越多越凶；只是「不在吉日表」的算轻。仍分不出就并列。',
];
