/**
 * 今日页首句后面的「为什么」：说今天逢的是什么、管哪些事、那件小事从哪来（30 天验收 L01-5、L05-11：原来把上一句又说一遍）。
 * 月忌哪三天、只管大事，照撕页宜忌说明和 1.27.0（《协纪》卷十月忌所宜：剃头、求医）；「诸事不宜」照《协纪》月表这一天（server/almanac.ts buyi）。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData } from './almanacShared';
import type { DayTip } from './dayTip';
import { commonJi, nice } from './digest';
import { bigOk, GLOSS, JIANCHU_SAY, laoJi, LEAF_EVENT } from './plain';

// 首句写「请客吃饭」「结婚」这类平常叫法的，一样认得（N14f-1）
const ID = new Map([...EVENT_LIST.map((e) => [nice([showLabel(e.label)])[0] ?? '', e.id] as const), ...EVENT_LIST.map((e) => [showLabel(e.label), e.id] as const)]);
/** 这天逢的月忌、杨公忌是什么；点「逢杨公忌」那块牌子也先讲这一句（N32-16、N36-L）。 */
export const laoSay = (ji: string[], lunar: string, day: string): string[] => [
  ...(laoJi(ji) === '月忌' ? [`月忌是每月初五、十四、廿三，${day}${lunar.slice(-2)}；老说法这三天不办搬家、结婚、开业这类大事，理发、看病不在内`] : []),
  ...(ji.includes('杨公忌日') ? [`杨公忌一年十三天，${day}是其中一天；老说法不办搬家、结婚、动土这类大事，平常过日子不管`] : []),
];
export function whyDay(f: Pick<AlmanacLeafData, 'lunarLabel' | 'ganzhi' | 'jianchu' | 'huangHei' | 'ji' | 'chong'> & Partial<Pick<AlmanacLeafData, 'smallWhy'>>, day: string, tiers: AlmanacLeafData['tiers'], o: { me?: string; tip?: DayTip; off?: boolean; /** 首句原话：宜哪几件，先答这几件（N36-J） */ lead?: string; /** 他正在看的那件事：叫法和这天的等级（N19f-2） */ ask?: { name: string; tier: string } } = {}): string {
  const out: string[] = [];
  const named = (/(?:^|[^不忌多])宜([^，。；]+)/.exec(o.lead ?? '')?.[1] ?? '').split('、').filter((l) => /吉/.test(tiers?.[ID.get(l)!] ?? ''));
  if (named.length) out.push(`说宜${named.join('、')}，是几部书合起来看，${named.length > 1 ? '这几件' : '这件'}${day}是吉的`);
  if (o.me) out.push(`${day}是${f.ganzhi[1]}日，正好冲属${f.chong}的，${o.me}属${f.chong}，所以大事另挑`);
  // 后面另说理发逢什么的，这里不先说「理发不在内」（r33e-4）
  out.push(...laoSay(f.ji, f.lunarLabel, day).map((x) => (o.off ? x.replace('理发、看病不在内', '看病不在内') : x)));
  if (f.jianchu === '破' && !o.me) out.push(`${day}是破日，和这个月相冲，书上说搬家、结婚、开业、签约这些大事避开`);
  if (f.ji.includes('诸事不宜')) out.push(`《协纪辨方书》把${day}排在最末一等，说的是要挑日子的大事`);
  const mark = f.ji.find((x) => !LEAF_EVENT.has(x) && !/诸事不宜|月忌|杨公忌|月破/.test(x));
  const gloss = mark && GLOSS[mark.replace(/日?（.*$|日$/g, '')];
  if (gloss) out.push(`${day}逢${mark.replace(/（.*$/, '')}：${gloss}`);
  if (!out.length) {
    // 有宜办的先说宜办的，不说「没有哪件特别合适」：下一行就写着宜什么（N14f-1、N19f-2）
    const bad = commonJi(f.ji.map(showLabel)).slice(0, 3).join('、'), good = nice(EVENT_LIST.filter((e) => /吉/.test(tiers?.[e.id] ?? '')).map((e) => showLabel(e.label))).slice(0, 3), dark = f.huangHei === '黑道' ? `${day}是黑道日，老说法里凶神当值，办大事差一些` : '';
    out.push([dark, named.length || dark ? '' : good.length ? `${good.join('、')}${day}几部书合起来看是吉的` : `${day}几部书合起来看，没有哪件大事特别合适`, bad && `书上点名忌${bad}`].filter(Boolean).join('；') || `别的大事${day}没有特别合适的`);
  }
  if (o.ask && /吉|凶/.test(o.ask.tier) && !named.includes(o.ask.name)) out.unshift(`你在看的${o.ask.name}，${day}${o.ask.tier}`);
  const ok = bigOk(tiers).filter((l) => !named.includes(l) && !out.some((x) => x.includes(`${l}`) && x.includes('是吉的'))).slice(0, 2);
  if (ok.length) out.push(`${ok.join('、')}几部书合起来看是吉的，所以还能办`);
  // 四格写「平」、首句写「大事多半不宜」：到底行不行说清（L06-6）
  const flat = ([['qiyue', '签约'], ['banjia', '搬家'], ['kaiye', '开业']] as const).filter(([id]) => tiers?.[id] === '平').map(([, l]) => l);
  if (flat.length) out.push(`${flat.join('、')}是「平」：定了的照办，还没定的挑个更好的日子`);
  if (o.off) {
    const w = f.smallWhy?.titou ?? [], book = w.find((n) => n.startsWith('《')), n = w.find((x) => !x.startsWith('《'));
    out.push(!/凶/.test(tiers?.titou ?? '') ? `理发是${day}白天没有合适的时辰` : n ? `理发另有一条：逢「${n}」，老书说不宜，不急的改天` : `理发是${book ?? '老书'}说${day}不宜`);
  }
  const tip = o.tip && (!o.lead || o.lead.includes(o.tip.t.replace('适合', ''))) ? o.tip : undefined;
  if (tip?.book) out.push(`「${tip.t.replace('适合', '')}」照的是《${tip.book}》${day}宜「${tip.q}」`);
  else if (tip && f.jianchu !== '破') out.push(`${day}是${f.jianchu}日，${JIANCHU_SAY[f.jianchu]?.split(/[，。]/)[0] ?? ''}，所以说${tip.t}`);
  return `${out.join('。')}。上班、平常出门照常。`;
}
