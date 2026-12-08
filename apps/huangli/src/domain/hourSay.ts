/**
 * 十二时辰「为什么」的第一层：每个时辰一句白话结论（第二轮试用 n1、n2、u4：每个时辰 5–10 行，读到午时就放弃了）。
 * 只用服务器已给的等级与吉凶项（server/shichen.ts），不另判；书名、神煞全名、推法都留在第二层「看依据」。
 * 先给一句「早上 7–9 点还行」，再说原因（第三轮 C-16，y1）；原因不再重复等级、不出五不遇、相刑这类术语（C-15）。
 * 黄道却判凶、黑道却判吉的，在这一句里点明原因（「虽是黄道，但……」）。
 */
import type { ZiliaoHour } from './almanacShared';

/** 白天时辰（7–21 点）：辰巳午未申酉戌。「最好」先列这些（第二轮试用 n2、n4：凌晨的时辰带娃、上班都用不上）。 */
export const isDayHour = (zhi: string) => '辰巳午未申酉戌'.includes(zhi);

/** 时辰的家常说法（第三轮 C-16，y1：「早上 7–9 点还行」）。 */
const PERIOD: Record<string, string> = { 子: '半夜 11–1 点', 丑: '凌晨 1–3 点', 寅: '凌晨 3–5 点', 卯: '清早 5–7 点', 辰: '早上 7–9 点', 巳: '上午 9–11 点', 午: '中午 11–1 点', 未: '下午 1–3 点', 申: '下午 3–5 点', 酉: '傍晚 5–7 点', 戌: '晚上 7–9 点', 亥: '夜里 9–11 点' };
const PLAIN: Record<string, string> = { 大吉: '很好', 吉: '好', 次吉: '还行', 平: '一般', 凶: '不宜，避开', 大凶: '很不宜，避开' };

// 逐条吉凶项 → 短语（按严重程度排，句子里最多说两样）；不出术语（第三轮 C-15：五不遇、相刑、空亡看不懂）
const BAD: [RegExp, string][] = [
  // 时破、五不遇直接定等级（1.21.0），放最前，句子里一定说到
  [/^时破/, '和这天相冲'],
  [/^五不遇/, '和这天相克'],
  [/^交节前/, '还没交节，按上个月算这天不宜'],
  [/^你家：女命/, '对新娘不利'],
  [/^你家：\S时冲新[郎娘]的生肖/, '和新人的生肖相冲'],
  [/^你家：时支\S冲本命/, '和你家人的生肖相冲'],
  [/^你家：\S时与新[郎娘]的生肖相害/, '和新人的生肖相害'],
  [/^你家：\S时冲房子坐向/, '和你家房子朝向相冲'],
  [/^时冲月建/, '和这个月相冲'],
  [/^时冲太岁/, '和今年太岁相冲'],
  [/^截路空亡/, '走陆路出门犯忌'],
  [/^旬中空亡/, '办这件事容易落空'],
  [/^(孤辰|寡宿)/, '对婚姻不利'],
  [/择时断例/, '这件事最忌这个时辰'],
  [/^时刑/, '和这天稍有相犯'],
  [/^时害/, '和这天有些不和'],
  [/^(天罡|河魁)/, '碰上凶神'],
  [/^司命只管白天/, '这个黄道只管白天'],
];
const GOOD: [RegExp, string][] = [
  [/^贵人登天门/, '贵人当值'],
  // 「化解」说清化解的是什么（第三轮 C-17）
  [/^你家：合解冲/, '能化解这天冲你家的不利'],
  [/^你家：(通关|化泄)/, '能调和这天克你家的不利'],
  [/^你家：/, '和你家相合'],
  [/择时断例/, '正宜办这件事'],
  [/^(天乙贵人|天官贵人|福星贵人|吉星贵人星)/, '有贵人'],
  [/^(时合|与日支三合)/, '和这天相合'],
  [/^八禄/, '主财禄'],
  [/^喜神时/, '喜神当值'],
  [/^驿马/, '利出门'],
  [/^吉星/, '有吉星'],
];
// 每一项只认表里第一条对上的短语（「旬中空亡（本事所忌，《选择》择时断例）」不再同时算成「最忌这个时辰」）
const phrases = (xs: string[], table: [RegExp, string][]) => {
  const hit = new Set(xs.map((x) => table.findIndex(([re]) => re.test(x))));
  return [...new Set(table.filter((_, i) => hit.has(i)).map(([, p]) => p))];
};
/** 「和这天相克、和这天稍有相犯」→「和这天相克、稍有相犯」。 */
const join2 = (ps: string[]) => ps.slice(0, 2).map((p, i) => (i && p.startsWith('和这天') && ps[0].startsWith('和这天') ? p.slice(3) : p)).join('、');

/** 原因（不含等级）：出日课的推荐时辰按钮已写等级，只接这一句（第三轮 C-12、C-16）。 */
export function hourWhy(h: ZiliaoHour): string {
  const bads = join2(phrases(h.bad, BAD));
  const goods = join2(phrases(h.good, GOOD).filter((p) => p !== '贵人当值'));
  const tianmen = h.good.some((x) => x.startsWith('贵人登天门'));
  const dao = h.huang ? '黄道' : '黑道';
  let s: string;
  switch (h.verdict) {
    case '大吉':
      s = tianmen ? (h.huang ? '黄道，又有贵人当值' : '虽是黑道，但有贵人当值，凶神都躲开') : h.huang ? `黄道${goods ? `，又${goods}` : ''}，几部古书都说好` : `虽是黑道，但${goods || '有吉神照着'}`;
      break;
    case '吉':
      s = h.huang ? `黄道${goods ? `，${goods}` : ''}` : `虽是黑道，但${goods || '有吉神照着'}`;
      break;
    case '次吉':
      s = tianmen && bads ? `有贵人当值，本来很好，但${bads}，打了折扣` : h.huang ? `黄道，但${bads || '古书说法不一'}` : `虽是黑道，但${goods || '有吉神照着'}`;
      break;
    case '平':
      s = bads && goods ? `${goods}，又${bads}，好坏相抵` : bads ? `${dao}，但${bads}` : goods ? `${dao}，${goods}，但古书说法不一` : '没有特别的吉凶，小事可以';
      break;
    case '凶':
      s = h.huang ? `虽是黄道，但${bads || '几部古书说不宜'}` : bads ? `黑道，又${bads}` : goods ? `黑道，虽${goods}，几部古书仍说不宜` : '黑道，几部古书说不宜';
      break;
    default:
      s = h.huang ? `虽是黄道，但${bads || '几部古书都说不宜'}` : `黑道${bads ? `，又${bads}` : ''}，几部古书都说不宜`;
  }
  // 好时辰只对某些事要留意的，补半句（大事冲太岁、走陆路截路、嫁娶上任修造逢旬空）
  if (['大吉', '吉', '次吉'].includes(h.verdict)) {
    const also = [
      h.notes.some((n) => n.startsWith('出门注意')) && '走陆路出远门的避开',
      h.notes.some((n) => n.startsWith('嫁娶、上任、修造注意')) && '嫁娶、上任、修造的避开',
      h.notes.some((n) => n.startsWith('时刑注意')) && !s.includes('稍有相犯') && '和这天稍有相犯，介意的可避开',
    ].filter(Boolean);
    // 前半句已说「相犯」的不再说一遍，紧接着说「介意的可避开」，免得接在别的事后面指代不清（第三轮 C-16，u4）
    if (h.notes.some((n) => n.startsWith('时刑注意')) && s.includes('稍有相犯')) s += '，介意的可避开';
    if (also.length) s += `；只是${also.join('，')}`;
    // 冲太岁只忌大事：结论先说「办小事」，这里说原因，不再「大吉……大事不用」（第三轮 C-16，n3）
    if (bigOnly(h)) s += '；和今年太岁相冲，婚嫁、搬家等大事不用';
  }
  return `${s}。`;
}
const bigOnly = (h: ZiliaoHour) => ['大吉', '吉', '次吉'].includes(h.verdict) && h.notes.some((n) => n.startsWith('大事注意'));

/** 一句结论：「早上 7–9 点还行」（第三轮 C-16，y1）。 */
export const hourLead = (h: ZiliaoHour) => `${PERIOD[h.zhi] ?? `${h.zhi}时`}${bigOnly(h) ? `办小事${PLAIN[h.verdict]}` : PLAIN[h.verdict] ?? h.verdict}`;

/** 一个时辰一句话：结论 + 原因。今日页、选日子的「为什么」都用这一句。 */
export const hourSay = (h: ZiliaoHour) => `${hourLead(h)}：${hourWhy(h)}`;
