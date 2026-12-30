/**
 * 日课单的时辰分类（N39-1、2）：候选卡「能用的钟点」、定日后的推荐与避开、两日比较、定稿前核对、核对单都只问这一处；
 * 服务器排候选（server/almanac.ts，pro）和页面用同一个函数。十二个时辰每个必落一类。
 */
import { URGENT_SANG, isGood, noHourDay, type AlmanacJudgedData, type EventId, type ZiliaoHour } from './almanacShared';
import { dayOnly, onlyHours } from './rank';
import { PERIOD, bannedHours, hourWindow, jieTag, noRec, usableWindow, windowText, xphFallback, xphSay } from './hourSay';

type Hour = Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>;
/** rec 推荐（时段里的大吉、吉、次吉）；calm 时段里的「平」，不凶也能用；back 只剩和新人不合的，退一步用；late 推荐的时段（安葬、出殡先挑上午）以外、这件事仍能办的钟点里不凶的；outer 时段外不凶的；bad 不推荐（专门忌、和新人刑破害）；avoid 凶、点名勿取、交节以前。 */
export type HourKind = 'rec' | 'calm' | 'back' | 'late' | 'outer' | 'bad' | 'avoid';
/** 这件事专门忌的，和刑、破、害新郎或新娘的（纳采、安床也算，第九轮 J8）。 */
export const hitsWed = (h: Hour) => noRec(h) || (h.notes ?? []).some((x) => /^刑破害注意：\S时与新[郎娘]/.test(x));
/** 这个时辰和哪位新人怎么不合：「和新郎相破、和新娘相刑、相害」；没有给空（N39g-4：原来三样一起写，同行一眼看得出不准）。 */
export function wedHit(h: Pick<Hour, 'bad' | 'notes'>): string {
  const by = new Map<string, Set<string>>();
  for (const x of [...(h.bad ?? []), ...(h.notes ?? [])]) for (const m of x.matchAll(/与(新[郎娘])[^，；：]*?(相刑|相破|相害)/g)) by.set(m[1], (by.get(m[1]) ?? new Set()).add(m[2]));
  return [...by].map(([w, ks]) => `和${w}${[...ks].join('、')}`).join('，');
}
export function hourKinds(hours: Hour[], cautions: string[] | undefined, event: string): Map<string, HourKind> {
  const ban = bannedHours(cautions), win = hourWindow(event);
  const back = xphFallback(hours, ban, win)?.h.zhi;
  return new Map(hours.map((h): [string, HourKind] => [h.zhi,
    /凶/.test(h.verdict) || ban.has(h.zhi) || jieTag(h) ? 'avoid'
    : h.zhi === back ? 'back'
    : hitsWed(h) ? 'bad'
    : !win.includes(h.zhi) ? (usableWindow(event).includes(h.zhi) ? 'late' : 'outer')
    : h.verdict === '平' ? 'calm' : 'rec']));
}

/** 这天这件事能用的几个时辰（N40-13：候选卡「只有几点能用」、定日后的时辰栏、核对单、两日比较同一份）。 */
export const usableHours = <T extends Hour>(hours: T[], cautions: string[] | undefined, event: string): T[] => ((kinds) => hours.filter((h) => ['rec', 'calm', 'back', 'late'].includes(kinds.get(h.zhi)!)))(hourKinds(hours, cautions, event));
/** 能用的只剩一两个时写出来（候选卡 few）。 */
const fewOf = (use: Hour[]) => (use.length <= 2 ? use.map((h) => PERIOD[h.zhi]).join('、') : '');
/** 推荐的时段里一个好时辰都没有、这件事仍能办的（安葬午后的，或只有「平」的）：和候选卡同一句「只有几点能用」。有好时辰、退一步的或一个能用的都没有的，给空。 */
export function usableSay(hours: Hour[], cautions: string[] | undefined, event: string): string {
  const use = usableHours(hours, cautions, event), kinds = hourKinds(hours, cautions, event);
  if (!use.length || use.some((h) => ['rec', 'back'].includes(kinds.get(h.zhi)!))) return '';
  return `${windowText(hourWindow(event))}没有${use.some((h) => kinds.get(h.zhi) === 'calm') ? '好' : '合适的'}时辰，${dayOnly(onlyHours({ few: fewOf(use) }, event)) || `这天能用的有${use.map((h) => PERIOD[h.zhi]).join('、')}`}`;
}

/** 开席不择时；成服照礼排，不拿时辰当门槛。 */
const NO_PICK = new Set(['manyue', 'bairi', 'yanke', 'chengfu']);
/** 候选的一天按上面的分类写「只有几点能用」；一个能用的都没有的，写成 noHourDay 认的那句，就不进候选。等级、排序键不动。 */
export function withHours(d: AlmanacJudgedData, hours: Hour[], event: string): AlmanacJudgedData {
  if (NO_PICK.has(event) || noHourDay(d)) return d;
  const kinds = hourKinds(hours, d.cautions, event);
  const span = usableWindow(event);
  // 跨着交节、后段能用的（服务器那句已写钟点）
  const half = hours.filter((h) => jieTag(h).startsWith('跨交节') && !/凶/.test(h.verdict) && !hitsWed(h) && !bannedHours(d.cautions).has(h.zhi));
  const use = usableHours(hours, d.cautions, event);
  const { few: _few, ...rest } = d;
  if (!use.length && !half.length) {
    const wed = hours.some((h) => span.includes(h.zhi) && kinds.get(h.zhi) === 'bad');
    return { ...rest, cautions: [...d.cautions.filter((c) => !/^只有[^：]+能用：/.test(c)), `这天没有能用的时辰：这件事一般在 ${windowText(span)}办，这段时间里的时辰${wed ? '不是凶，就是犯这件事的忌，或和新人相刑、相破、相害' : '都不合适'}`] };
  }
  // 交节那天服务器写了「只有……能用」：去掉这里不算能用的
  if (hours.some((h) => jieTag(h))) {
    const no = hours.filter((h) => !use.includes(h) && !half.includes(h)).map((h) => h.zhi).join('');
    return { ...d, cautions: d.cautions.map((c) => (/^只有[^：]+能用：/.test(c) && no ? c.replace(new RegExp(`(^只有|能用的只有|、)(?:[${no}]时（[^）]*）、?)+`, 'g'), '$1').replace(/、(?=能用|$)/g, '') : c)) };
  }
  const back = use.find((h) => kinds.get(h.zhi) === 'back');
  const x = back && xphFallback(hours, bannedHours(d.cautions), hourWindow(event));
  const few = x ? `＃${xphSay(x, hourWindow(event))}` : fewOf(use) ? `${fewOf(use)}${event === 'jiaqu' ? '，指接亲出门的时辰，其余流程不受限' : ''}` : '';
  // 平常时段以外的吉时，只有丧事算（下葬午后照样能办）；签约只剩 7–9 点的，和选日子一样算没有好钟点
  const nh = !half.length && !use.some((h) => kinds.get(h.zhi) === 'rec' || (kinds.get(h.zhi) === 'late' && h.verdict !== '平' && URGENT_SANG.has(event as EventId)));
  return { ...rest, ...(few ? { few } : {}), ...(nh ? { nh: true } : {}) };
}

/** 服务器没分过时辰的好日子（网页先更新了）：去掉「只有几点能用」，候选卡不写旧的钟点。 */
export function bareHours(d: AlmanacJudgedData): AlmanacJudgedData {
  if (d.proHrs || !isGood(d)) return d;
  const { few: _few, ...rest } = d;
  return { ...rest, cautions: d.cautions.filter((c) => !/^只有[^：]+能用：/.test(c)) };
}
