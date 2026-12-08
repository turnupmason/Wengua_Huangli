/**
 * 十二时辰「为什么」的第一层：每个时辰一句白话结论（第二轮试用 n1、n2、u4：每个时辰 5–10 行，读到午时就放弃了）。
 * 只用服务器已给的等级与吉凶项（server/shichen.ts），不另判；书名、神煞全名、推法都留在第二层「看依据」。
 * 黄道却判凶、黑道却判吉的，在这一句里点明原因（「虽是黄道，但……，所以避开」）。
 */
import type { ZiliaoHour } from './almanacShared';

/** 白天时辰（7–21 点）：辰巳午未申酉戌。「最好」先列这些（第二轮试用 n2、n4：凌晨的时辰带娃、上班都用不上）。 */
export const isDayHour = (zhi: string) => '辰巳午未申酉戌'.includes(zhi);

// 逐条吉凶项 → 短语（按严重程度排，句子里最多说两样）
const BAD: [RegExp, string][] = [
  // 时破、五不遇直接定等级（1.21.0），放最前，句子里一定说到
  [/^时破/, '和这天相冲'],
  [/^五不遇/, '碰上五不遇'],
  [/^你家：女命/, '对新娘不利'],
  [/^你家：时支\S冲本命/, '和你家的人生肖相冲'],
  [/^你家：\S时冲房子坐向/, '和你家房子朝向相冲'],
  [/^时冲月建/, '和这个月相冲'],
  [/^时冲太岁/, '和今年太岁相冲'],
  [/^截路空亡/, '走陆路出门犯忌'],
  [/^旬中空亡/, '这件事忌逢空亡'],
  [/^(孤辰|寡宿)/, '婚嫁忌孤辰寡宿'],
  [/择时断例/, '这件事最忌这个时辰'],
  [/^时刑/, '和这天相刑'],
  [/^时害/, '和这天相害'],
  [/^天罡/, '碰上凶神天罡'],
  [/^河魁/, '碰上凶神河魁'],
  [/^司命只管白天/, '司命黄道夜里不算'],
];
const GOOD: [RegExp, string][] = [
  [/^贵人登天门/, '贵人登天门'],
  [/^你家：/, '和你家相合'],
  [/择时断例/, '正宜办这件事'],
  [/^(天乙贵人|天官贵人|福星贵人|吉星贵人星)/, '有贵人'],
  [/^(时合|与日支三合)/, '和这天相合'],
  [/^八禄/, '禄到'],
  [/^喜神时/, '喜神当值'],
  [/^驿马/, '利出门'],
  [/^吉星/, '有吉星'],
];
const phrases = (xs: string[], table: [RegExp, string][]) => {
  const out: string[] = [];
  for (const [re, p] of table) if (xs.some((x) => re.test(x)) && !out.includes(p)) out.push(p);
  return out;
};

/** 一个时辰一句话：等级 + 原因。 */
export function hourSay(h: ZiliaoHour): string {
  const bads = phrases(h.bad, BAD).slice(0, 2).join('、');
  const goods = phrases(h.good, GOOD).filter((p) => p !== '贵人登天门').slice(0, 2).join('、');
  const tianmen = h.good.some((x) => x.startsWith('贵人登天门'));
  const dao = h.huang ? '黄道' : '黑道';
  let s: string;
  switch (h.verdict) {
    case '大吉':
      s = tianmen ? (h.huang ? '黄道吉时，又逢贵人登天门，大吉' : '虽是黑道，但贵人登天门，凶神都躲开，所以大吉') : h.huang ? `黄道吉时${goods ? `，又${goods}` : ''}，几部古书都说好` : `虽是黑道，但${goods || '有吉神照着'}，所以大吉`;
      break;
    case '吉':
      s = h.huang ? `黄道吉时${goods ? `，${goods}` : ''}，可以用` : `虽是黑道，但${goods || '有吉神照着'}，可以用`;
      break;
    case '次吉':
      s = tianmen && bads ? `贵人登天门本是好时辰，但${bads}，所以只算次吉` : h.huang ? `黄道，但${bads || '古书说法不一'}，算次吉，可以用` : `虽是黑道，但${goods || '有吉神照着'}，算次吉，可以用`;
      break;
    case '平':
      s = bads && goods ? `${goods}，又${bads}，好坏相抵，平平` : bads ? `${dao}，但${bads}，平平` : goods ? `${dao}，${goods}，平平` : '没有特别的吉凶，小事可以';
      break;
    case '凶':
      s = h.huang ? `虽是黄道，但${bads || '几部古书说不宜'}，所以避开` : bads ? `黑道，又${bads}，避开` : goods ? `黑道，虽${goods}，几部古书仍说不宜，避开` : '黑道，避开';
      break;
    default:
      s = h.huang ? `虽是黄道，但${bads || '几部古书都说不宜'}，所以避开` : `黑道${bads ? `，又${bads}` : ''}，几部古书都说避开`;
  }
  // 好时辰只对某些事要留意的，补半句（大事冲太岁、走陆路截路、嫁娶上任修造逢旬空）
  if (['大吉', '吉', '次吉'].includes(h.verdict)) {
    const also = [
      h.notes.some((n) => n.startsWith('大事注意')) && '婚嫁、搬家等大事不用',
      h.notes.some((n) => n.startsWith('出门注意')) && '走陆路出远门的避开',
      h.notes.some((n) => n.startsWith('嫁娶、上任、修造注意')) && '嫁娶、上任、修造的避开',
      // 前半句已说「和这天相刑」的不再说一遍（第三轮 C-16，u4）
      h.notes.some((n) => n.startsWith('时刑注意')) && (s.includes('和这天相刑') ? '介意相刑的可避开' : '和这天相刑，介意的可避开'),
    ].filter(Boolean);
    // 「只是」接在好时辰后面，免得读成「大吉……大事不用」自相矛盾（C-16，n3）
    if (also.length) s += `；只是${also.join('，')}`;
  }
  return `${s}。`;
}
