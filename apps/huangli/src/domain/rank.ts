/**
 * 最吉、最凶的日子与理由（创始人 2026-12-06：「人们肯定选一个最吉的日子，相同逻辑做凶」「要所有古籍综合来看」）。
 * 排法就是综合评级（规则集 1.13.0 起，docs/decisions/0008-zonghe.md；1.14.0 起六票合看，0010-zonghe-liujia.md）：
 * 先比等级，同级再逐项比较排序键。这里只挑出排第一和排最后的日子，并说清理由与「为什么不是其他日子」。
 */
import { TIERS, compareZonghe, isGood, tierOf, type AlmanacJudgedData } from './almanacShared';
import { plainYxj, plainZonghe } from './plain';

/** 综合排序键各项的白话（与 server/zonghe.ts 的 key 同序）。 */
const KEY_LOSS = ['与家里人的出生年、房子朝向配合较差', '说可以的古书比它少、说不宜的比它多', '碰上的凶神按《协纪辨方书》算更重', '少了天赦、天德、月德这类能化解不吉的日子', '《协纪辨方书》记的好处少、坏处多', '《臞仙肘后神枢》的等级较低', '不是黄道日', '值日星宿古书说不吉', '《玉匣记》不是上吉'];

const same = (a: AlmanacJudgedData, b: AlmanacJudgedData) => compareZonghe(a, b) === 0;

/** 为什么是这一天：一句几部书怎么说，再只列有利的几条（最吉日不列凶话，AI 用户 u4、n1、n2）。 */
export function bestWhy(d: AlmanacJudgedData): string {
  if (!d.zonghe) return `${d.level}；${d.reasons.map(plainYxj).join('；') || `${d.jianchu}日`}`;
  const p = plainZonghe(d.zonghe);
  return `「${d.zonghe.tier}」：${[p.summary, ...p.good].join('；')}。`;
}
/** 为什么最凶：一句几部书怎么说，只列不利的几条，以及《玉匣记》所犯之忌（最凶日不夹好话，AI 用户 u4）。 */
export function worstWhy(d: AlmanacJudgedData): string {
  const ji = d.ji.filter((j) => !j.includes('不在《'));
  const head = d.zonghe ? (() => { const p = plainZonghe(d.zonghe!); return `「${d.zonghe!.tier}」：${[p.summary, ...p.bad].join('；')}。`; })() : d.level;
  return `${head}${ji.length ? `《玉匣记》说不宜的原因：${ji.map(plainYxj).join('；')}。` : ''}`;
}

/** 排在后面的几天各输在哪一条。 */
function behindOf(sorted: AlmanacJudgedData[], best: AlmanacJudgedData[]): { date: string; why: string }[] {
  if (!best.length) return [];
  const b = best[0];
  return sorted
    .filter((d) => !best.includes(d))
    .slice(0, 3)
    .map((d) => {
      if (tierOf(d) !== tierOf(b)) return { date: d.date, why: `综合等级只是${tierOf(d)}` };
      const [ka, kb] = [d.zonghe?.key ?? [], b.zonghe?.key ?? []];
      const i = ka.findIndex((x, j) => x !== kb[j]);
      return { date: d.date, why: i >= 0 ? `同为${tierOf(d)}，但${KEY_LOSS[i] ?? '排序靠后'}` : '排序靠后' };
    });
}

export function rankMonth(days: AlmanacJudgedData[]): { best: AlmanacJudgedData[]; worst: AlmanacJudgedData[]; behind: { date: string; why: string }[] } {
  const good = days.filter(isGood).sort(compareZonghe);
  const bad = days.filter((d) => !isGood(d)).sort(compareZonghe);
  const best = good.length ? good.filter((d) => same(d, good[0])) : [];
  const last = bad[bad.length - 1];
  const worst = last ? bad.filter((d) => same(d, last)) : [];
  return { best, worst, behind: behindOf(good, best) };
}

export const RANK_RULE = [
  '综合七部古书来看：《玉匣记》《钦定协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》对这件事各有说法，定出上吉、次吉、平、凶、大凶。',
  '同一等级里再依次比较：说宜的书数减说忌的书数、《协纪辨方书》的等次、有没有天赦、天德、月德这类能化解不吉的日子、《协纪辨方书》所记好坏多少、臞仙等级、是否黄道、值日二十八宿吉凶、《玉匣记》是否上吉。排第一的是最吉，排最后的是最凶；完全相同就并列。',
  `等级从好到坏：${TIERS.join('、')}。这是本 App 综合各书排的先后，不是某一本书的原话。`,
];
