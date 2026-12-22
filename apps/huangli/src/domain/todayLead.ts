/**
 * 今日页首屏那一句（第十一轮 r01-9、r39-1、r39-9）：先说今天能做的一两件小事，再用半句说大事怎样。
 * 和 leafSummary 同一份等级、同一份宜栏，只是短；为什么不宜，点「为什么」看 leafSummary 整句。
 * 给 null：这天的整句本来就先说宜什么（吉利的日子），照用整句。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData, type EventId } from './almanacShared';
import { dayTip } from './dayTip';
import { bigBad, bigOk, BIG_IDS, laoJi, LEAF_EVENT, smallOff, type SmallOpt } from './plain';

/** 随手能做的事；第三位标「玩」的，周末排前面。 */
const LIGHT: [EventId, string, true?][] = [
  ['yanke', '约人吃饭', true], ['titou', '理发'], ['diaoyu', '钓鱼', true], ['xiezhen', '拍照', true], ['muyu', '洗头洗澡'], ['zaihua', '种花', true], ['caiyi', '做衣服'], ['xueyi', '学手艺'], ['jisi', '拜神'],
];
/** 宜栏里没有小事、书里也没点名一件的日子（dayTip 没有出处的）：照建除那个字的本义（除＝除旧、收＝收进来，plain.ts JIANCHU_SAY）说一件平常事，十二天不重样。 */
const DAY_SAY: Record<string, string> = {
  建: '给新计划起个头', 除: '打扫、扔旧东西', 满: '把家里缺的补齐', 平: '把手头的事理顺', 定: '把计划定下来', 执: '给拖着的事收个尾',
  破: '清理坏掉的旧东西', 危: '慢一点、稳一点', 成: '把快做完的事做完', 收: '收拾屋子、整理东西', 开: '出去走走、见见朋友', 闭: '早点收工、在家歇着',
};
const LABEL = new Map(EVENT_LIST.map((e) => [e.id, e.label]));

/** 宜栏里随手能做的两件：周末先说玩的，平日每天换着开头，不天天举同样两件。 */
export function lightOf(yi: string[], date: string): string[] {
  const n = Math.round(Date.parse(date) / 864e5);
  const has = LIGHT.filter(([id]) => yi.includes(LABEL.get(id)!));
  const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
  const xs = weekend ? [...has.filter((x) => x[2]), ...has.filter((x) => !x[2])] : has.length ? [...has.slice(n % has.length), ...has.slice(0, n % has.length)] : [];
  return xs.slice(0, 2).map(([, t]) => t);
}

/** yi：页面上的宜栏（按我家合看过的）；fest：前面已先说了节俗，不再另说适合什么。 */
export function todayLead(f: Pick<AlmanacLeafData, 'date' | 'huangHei' | 'ji' | 'xiao'> & Partial<Pick<AlmanacLeafData, 'jianchu' | 'tiers'>>, yi: string[], day: string, tiers: AlmanacLeafData['tiers'], o: Pick<SmallOpt, 'me' | 'night'> & { fest?: boolean } = {}): string | null {
  if (!tiers) return null;
  const wang = laoJi(f.ji);
  const bad = !!wang || f.ji.includes('诸事不宜') || (!yi.length && bigBad(f.ji));
  if (!bad && !o.me && yi.length) return null;
  const light = lightOf(yi, f.date);
  if (o.me) return `${day}冲${o.me}，大事另挑日子；${light.length ? `${light.join('、')}可以` : '平常过日子没影响'}。`;
  const ok = bigOk(tiers);
  const flat = BIG_IDS.some((id) => tiers[id] && !/凶/.test(tiers[id]!));
  const mark = wang || f.ji.find((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')?.replace(/日$|（.*?）$/g, '').replace('月破', '破日');
  const why = bad && mark ? `（逢${mark}）` : '';
  const big = ok.length ? `大事多半不宜${why}，不过${ok.slice(0, 2).join('、')}还能办` : bad && !flat ? `大事别专门挑${why}` : `大事最好另挑日子${why}`;
  // 考试、看病的日子多半是定的，照常去，不在这一句里吓人；理发、洗澡挪得动
  const off = smallOff(tiers, { night: o.night }).filter((x) => x === '理发' || x === '洗澡');
  // 书里当天点名的一件小事，和「明天」那行、小组件、提醒同一件（dayTip.ts）
  // 按通用等级挑（f.tiers），我家不宜的才不说：不然按我家少了一件，挑出来的和小组件不是同一件
  const tip = dayTip({ ...f, tiers: f.tiers ?? tiers });
  const own = EVENT_LIST.find((e) => showLabel(e.label) === tip.k)?.id;
  const parts = [o.fest ? '' : light.length ? `适合${light.join('、')}` : tip.q && !(own && /凶/.test(tiers[own] ?? '')) ? `${tip.t}：${tip.s}` : DAY_SAY[f.jianchu ?? ''] ? `是${f.jianchu}日，适合${DAY_SAY[f.jianchu!]}` : '', big, off.length ? `${off.join('、')}改天` : bad ? '上班、出门照常' : ''].filter(Boolean);
  return `${o.fest ? '' : day}${parts.join('；')}。`;
}
