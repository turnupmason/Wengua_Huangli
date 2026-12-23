/**
 * 往后几天，几件事各有哪几天是吉日：「这一周」、过年安排、选日子的理发都从这里取（D-0042 第八节 3，N09-2），等级和常看、选日子同一个接口。
 * 白天没有能用时辰的、今天好钟点已经过了的、大年初一到初三不算，除夕写明是除夕（N03-5）；理发标出最近的一天和更好的一天（domain/nearBest.ts，和今日页同一处）。
 */
import { nowClock, type EventId } from '../domain/almanacShared';
import { goneToday } from '../domain/decisive';
import { plus } from '../domain/familyDays';
import { nearBest, yearEnd } from '../domain/nearBest';
import { fetchOften, type OftenItem } from './api';
import { loadStore } from './jia';
import { pickDefaults } from './pickArgs';

/** note：那天要一起说的，只有几点能用、逢归忌往亡（和选日子同一句）。top：最近、更好的那天。 */
export interface GoodDay { date: string; tier: string; note: string; top?: true }
/** 接口一次最多 8 天，几段同时取；取不到就抛。 */
export async function goodDays(from: string, n: number, items: OftenItem[]): Promise<Partial<Record<EventId, GoodDay[]>>> {
  const now = nowClock();
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(plus(from, i * 8), Math.min(8, n - i * 8), items)));
  const days = parts.flatMap((p) => p.days);
  return Object.fromEntries(items.map(({ e }, i) => {
    const eve = (d: string) => yearEnd(e, d) && !yearEnd(e, plus(d, -1));
    const all = days.map(({ date, tiers }) => ({ d: date, ...tiers[i], none: tiers[i].none || (yearEnd(e, date) && !eve(date)) || (date === now.day && (now.h >= 20 /* 选日子也是晚上 8 点起不算今天 */ || goneToday(e, tiers[i], now.h))) }));
    const hair = e === 'titou', good = all.filter((d) => /吉/.test(d.tier) && !d.none && !(hair && eve(d.d)) /* 理发列到除夕前一天（N09-新5） */);
    const x = hair ? nearBest(all.filter((d) => !eve(d.d))) : null;
    return [e, good.map((d): GoodDay => {
      const mark = d.d === x?.best?.d ? '更好的' : d.d !== x?.d ? '' : x.best ? '最近的' : '';
      return { date: d.d, tier: d.tier, ...(mark ? { top: true } : {}), note: [mark, eve(d.d) && '除夕', d.only, d.wg && `逢${d.wg}`].filter(Boolean).join('，') };
    })];
  }));
}
/** 剪完满三周起，头一个合适的日子：「该理发了」提醒、定日卡和办完那张卡上问的那句都用它（r02-J、N16-1）。四十多天里都没有给 undefined；取不到就抛。 */
export async function nextCut(cut: string, from = plus(cut, 21)): Promise<GoodDay | undefined> {
  const s = loadStore(), { couple, zhu } = pickDefaults('titou', s.sets[s.cur] ?? {}, nowClock().day);
  return (await goodDays([from, plus(cut, 21)].sort()[1], 24, [{ e: 'titou', couple, zhu }])).titou?.[0];
}
/** 只列得下 n 天的：最近、更好的一定在，其余近的在前。 */
export const topDays = (xs: GoodDay[], n: number) => [...xs.filter((x) => x.top), ...xs.filter((x) => !x.top)].slice(0, n).sort((a, b) => a.date.localeCompare(b.date));
