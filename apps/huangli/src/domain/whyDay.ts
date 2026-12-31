/**
 * 今日页首句后面的「为什么」：说今天逢的是什么、管哪些事、那件小事从哪来（30 天验收 L01-5、L05-11：原来把上一句又说一遍）。
 * 月忌哪三天、只管大事，照撕页宜忌说明和 1.27.0（《协纪》卷十月忌所宜：剃头、求医）；「诸事不宜」照《协纪》月表这一天（server/almanac.ts buyi）。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData } from './almanacShared';
import type { DayTip } from './dayTip';
import { commonJi, nice } from './digest';
import { bigOk, GLOSS, JIANCHU_SAY, laoJi, LEAF_EVENT } from './plain';

// 首句举的宜，只有这几样、只有这一种叫法（digest.ts nice；N14f-1）
const NICE = new Map(EVENT_LIST.flatMap((e) => nice([showLabel(e.label)]).map((n) => [n, e.id] as const)));
/** 这天逢的月忌、杨公忌是什么；点「逢杨公忌」那块牌子也先讲这一句（N32-16、N36-L）。 */
export const laoSay = (ji: string[], lunar: string, day: string, /** 这天理发也不宜（忌栏点了、按他算是凶）：不说「理发不在内」，另说一句（N36、r31h-9） */ cut = false): string[] => [
  ...(laoJi(ji) === '月忌' ? [`月忌是每月初五、十四、廿三，${day}${lunar.slice(-2)}；老说法这三天不办搬家、结婚、开业这类大事，${cut ? '看病不在内' : '理发、看病不在内'}`] : []),
  ...(ji.includes('杨公忌日') ? [`杨公忌一年十三天，${day}是其中一天；老说法不办搬家、结婚、动土这类大事，平常过日子不管`] : []),
];
export function whyDay(f: Pick<AlmanacLeafData, 'lunarLabel' | 'ganzhi' | 'jianchu' | 'huangHei' | 'ji' | 'chong'> & Partial<Pick<AlmanacLeafData, 'smallWhy' | 'monthGanzhi'>>, day: string, tiers: AlmanacLeafData['tiers'], o: { me?: string; tip?: DayTip; /** 首句那件小事不是照书排的：叫法，去掉「适合」 */ small?: string; off?: boolean; /** 首句原话：宜哪几件，先答这几件（N36-J） */ lead?: string; /** 他正在看的那件事：叫法和这天的等级（N19f-2）；不好的不说（N23g-1） */ ask?: { name: string; tier: string }; /** 理发页那条原因，两处同一句（N03-23）；没取到用撕页带的 */ hair?: string; /** 前面刚问过的那一问（whyAsk）：同一件事不再从头说 */ q?: string } = {}): string {
  const out: string[] = [];
  const said = (o.lead ?? '').split('大事')[0], named = [...NICE.keys()].filter((l) => said.includes(l) && /吉/.test(tiers?.[NICE.get(l)!] ?? '')).sort((a, b) => said.indexOf(a) - said.indexOf(b));
  // 首句没说「还能办」的，别的吉的大事一起说；说了的，放在后面单说为什么还能办。叫法只用首句那几样（安床、买房不举）
  const can = /还能办|可以，别的大事/.test(o.lead ?? ''), ok = nice(bigOk(tiers)).filter((l) => !named.includes(l)).slice(0, 2), good = can ? named : [...named, ...ok];
  if (good.length) out.push(`${good.join('、')}，${day}几部书合起来看是吉的`);
  if (o.me) out.push(`${day}是${f.ganzhi[1]}日，冲属${f.chong}的，${o.me}属${f.chong}，所以大事另挑`);
  // 后面另说理发逢什么的，这里不先说「理发不在内」（r33e-4）
  const asked = /月忌|杨公忌/.exec(o.q ?? '')?.[0];
  out.push(...laoSay(f.ji, f.lunarLabel, day, o.off).map((x) => (asked && x.startsWith(asked) ? x.replace(/^.*?老说法(这三天)?/, `老说法${asked}`) : x)));
  if (f.jianchu === '破' && !o.me) out.push(`${day}是破日，和这个月相冲，书上说搬家、结婚、开业、签约这些大事避开`);
  if (f.ji.includes('诸事不宜')) out.push(`《协纪辨方书》把${day}排在最末一等，说的是要挑日子的大事`);
  const mark = f.ji.find((x) => !LEAF_EVENT.has(x) && !/诸事不宜|月忌|杨公忌|月破/.test(x));
  const gloss = mark && GLOSS[mark.replace(/日?（.*$|日$/g, '')];
  const eve = /前一天/.test(o.q ?? ''); // 上面刚答过四离、四绝是什么，不再说一遍
  if (gloss && !(eve && /四[离绝]/.test(mark))) out.push(`${day}逢${mark.replace(/（.*$/, '')}：${gloss}`);
  if (!out.length) {
    // 有宜办的先说宜办的，不说「没有哪件特别合适」：下一行就写着宜什么（N14f-1、N19f-2）
    const bad = commonJi(f.ji.map(showLabel)).slice(0, 3).map((l) => nice([l])[0] ?? l).join('、'), good = nice(EVENT_LIST.filter((e) => /吉/.test(tiers?.[e.id] ?? '')).map((e) => showLabel(e.label))).slice(0, 3), dark = f.huangHei === '黑道' ? `${day}是黑道日，老说法里凶神当值，办大事差一些` : '';
    out.push([dark, named.length || dark ? '' : good.length ? `${good.join('、')}，${day}几部书合起来看是吉的` : `${day}几部书合起来看，没有哪件大事特别合适`, bad && `书上点名忌${bad}`].filter(Boolean).join('；') || `别的大事${day}没有特别合适的`);
  }
  if (o.ask && /吉/.test(o.ask.tier) && !out.some((x) => x.includes(o.ask!.name) && x.includes('是吉的')) /* 后面刚要说它吉，不连说两遍 */) out.unshift(`你在看的${o.ask.name}，${day}${o.ask.tier}`);
  const still = can ? ok.filter((l) => !out.some((x) => x.includes(l) && x.includes('是吉的'))) : [];
  if (still.length) out.push(`${still.join('、')}几部书合起来看是吉的，所以还能办`);
  // 四格写「平」、首句写「大事多半不宜」：到底行不行说清（L06-6）
  const flat = ([['qiyue', '签约'], ['banjia', '搬家'], ['kaiye', '开业']] as const).filter(([id]) => tiers?.[id] === '平').map(([, l]) => l);
  if (flat.length) out.push(`${flat.join('、')}是「平」：定了的照办，还没定的挑个更好的日子`);
  if (o.off) {
    const w = f.smallWhy?.titou ?? [], book = w.find((n) => n.startsWith('《')), n = w.find((x) => !x.startsWith('《') && !/死/.test(x)) /* 「受死」「死气」不写在首页（盲审五 w46m-L7） */;
    const hair = o.hair?.replace(/这天/g, day), same = !!hair && [/破日/, /最末一等/, /冲/, /月忌/].some((re) => re.test(hair) && re.test(out.join('。'))); // 上面刚说过的，不再说一遍
    out.push(!/凶/.test(tiers?.titou ?? '') ? f.ji.includes('理发剃头') ? '理发另说：书上点名忌理发，不急的改天' : o.me ? '理发也一样，不急的改天' /* 没钟点就是因为冲他（盲审 s01） */ : `理发：${day}白天没有合适的时辰` : hair ? (same ? '理发也一样，不急的改天' : `理发另说：${hair}，不急的改天`) : n ? `理发：老书说${day}不宜（叫「${n}」），不急的改天` : `理发：${book ?? '老书'}说${day}不宜`);
  }
  const tip = o.tip && (!o.lead || o.lead.includes(o.tip.t.replace('适合', ''))) ? o.tip : undefined;
  if (tip?.book) out.push(`「${tip.t.replace('适合', '')}」照的是《${tip.book}》${tip.book === '宿曜经' ? `星期${'日一二三四五六'[new Date(`${tip.d}T00:00:00Z`).getUTCDay()]}` : f.monthGanzhi ? `${f.monthGanzhi[1]}月${f.ganzhi}日` : day}宜「${tip.q}」`) /* 写明星期几、哪个月哪一日，点过去对得上那一行（r26i-1） */;
  else if (o.small && o.lead?.includes(o.small)) out.unshift(`「${o.small}」是平常小事，不是书上排的，哪天做都行`); // N36-C：点开得说凭什么
  // 大字说的就是这件：先交代不是书上排的，再说那天怎样；破日也交代（盲审七 y59f-9）
  else if (tip && f.jianchu === '破') out.unshift(`「${tip.t.replace('适合', '')}」是平常小事，不是书上排的，哪天做都行`);
  else if (tip) out.unshift(`${day}是${f.jianchu}日，${JIANCHU_SAY[f.jianchu]?.split(/[，。]/)[0] ?? ''}，顺着说一件平常小事：${tip.t.replace('适合', '')}，不是书上排的，哪天做都行` /* 盲审六 x59m-7 */);
  return `${out.join('。')}。${eve ? '' /* 那一问答的就是「近处走动、上班不管」 */ : '上班、平常出门照常。'}`;
}
