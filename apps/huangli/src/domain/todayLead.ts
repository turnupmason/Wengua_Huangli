/**
 * 今日页首句后面说大事的那半句（第十一轮 r01-9、r39-1）：和 leafSummary 同一份等级、同一份宜栏，只是短；为什么不宜，点「为什么」看整句。
 * 前面那句（今天能做什么、拿哪一格打头）不在这里：和提醒、小组件同取 services/talk.ts talkOn（D-0044）。
 * 给空：这天有平常人会办的宜，或那句里已经说到大事怎样。
 */
import { showLabel, type AlmanacLeafData } from './almanacShared';
import { commonYi } from './digest';
import { homeYi, type Home } from './homeSay';
import type { Talk } from './talk';
import { bigBad, bigOk, BIG_IDS, laoJi, LEAF_EVENT, smallOff, type SmallOpt } from './plain';

/** yi：页面上的宜栏（按我家合看过的）；say：前面那句。 */
export function bigLine(f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], say: string, o: Pick<SmallOpt, 'night'> & { home?: Home } = {}): string {
  const { home } = o;
  if (!tiers || home?.yue?.(f.date) || /大事|另挑|换一天|不赶/.test(say)) return '';
  const wang = laoJi(f.ji), common = commonYi(homeYi(home, f.date, yi.map(showLabel)));
  const bad = !!wang || f.ji.includes('诸事不宜') || (!yi.length && bigBad(f.ji));
  if (!bad && common.length) return '';
  const ok = homeYi(home, f.date, bigOk(tiers)); // 怀着孩子的不举安床、搬家，和提醒一样
  const flat = BIG_IDS.some((id) => tiers[id] && !/凶/.test(tiers[id]!));
  const mark = wang || f.ji.find((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')?.replace(/日$|（.*?）$/g, '').replace('月破', '破日');
  const why = bad && mark ? `（逢${mark}）` : '';
  const big = ok.length ? `大事多半不宜${why}，不过${ok.slice(0, 2).join('、')}还能办` : bad && !flat ? `大事别专门挑${why}` : `大事最好另挑日子${why}`;
  // 考试、看病的日子多半是定的，照常去；洗澡是每天的事：都不在这一句里说改天（D-0042 第三条）；刚剪过的不用说（N14-7）
  const off = smallOff(tiers, { night: o.night }).some((x) => x === '理发' && !home?.done?.(x, f.date));
  return `${big}${off && !say.includes('理发') ? '；理发改天' : ''}。`;
}

/** 今日页首句整句：t 是当天那句话，后面接大事那半句。fest：节俗一句页面上已经另起一行了，这里不重说。day：「今天」「明天」「这天」。 */
export function leadLine(t: Pick<Talk, 'say'>, f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], day: string, o: Pick<SmallOpt, 'night'> & { home?: Home; fest?: string } = {}): string {
  const say = (o.fest && t.say.startsWith(o.fest) ? t.say.slice(o.fest.length) : t.say).replace(/今天/g, day);
  return `${say}${bigLine(f, yi, tiers, say, o)}`;
}
