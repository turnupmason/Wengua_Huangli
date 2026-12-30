/** 过年安排要问服务器的两样：每天的好时辰（和每天一句同一处算）、年前哪几天宜理发、搬家、出远门（和常看、选日子同一处算，按「我家」）。 */
import type { EventId } from '../domain/almanacShared';
import { shareBase } from '../domain/shareBase';
import { EVE_LATE, eveHome, eveLate } from '../domain/callHome';
import { gap, offNewYear, plus } from '../domain/familyDays';
import { rowSay, type Guonian } from '../domain/guonian';
import type { IcsDay } from '../domain/ics';
import { EVE_FAR, eveFar, type Season } from '../domain/season';
import { nianLocal, nowClock } from '../domain/almanacShared';
import { leftOf } from '../domain/drive';
import { clockAt, goodDays, noteSay, topDays, type GoodDay } from './goodDays';
import { fetchOften } from './api';
import { dayGz } from '../domain/ganzhi';
import { hitsZhi, homeNow } from './digest';
import { mournYear } from './family';
import { eventState, healing, justCut, readAsk, readDailyCal } from './homeLine';
import type { Jia } from './jia';
import { pickDefaults } from './pickArgs';

/** 过年安排放过手机日历了没有（按哪一年的春节记）。 */
/** 开店开厂、家里那张「一年到头」的除夕、尾牙提前几天说：两处放的是同一条，后放的不能把提前那几声抹掉。 */
export const ROUND_AHEAD: Record<string, number> = { chuxi: 21, weiya: 14 };
export const nianPut = (g: Pick<Guonian, 'spring'>) => readAsk()['历年'] === g.spring.slice(0, 4);
/**
 * 过年安排加到日历的几条。点回来停在那一件上（k）。除夕前 35 天先说一声，头一声不用等到腊八（N34）。
 * 每天一句（前一晚那种）已经放到那天的，那晚它会说过节，这条只列着、不再响（N34h-3）；反过来的在 pickedIcs.ts dailyIcs。
 */
export function guonianIcs(g: Pick<Guonian, 'eve'>, rows: Season[], hours: Record<string, string | undefined>, today: string, /** 在国外、一个人过的，一周做一件那几条（services/abroad.ts）；没有这张单子的给 undefined */ weekly?: { date: string; title: string; note: string }[], book: (s: Season) => string | undefined = () => undefined /* 书里那一句 */): IcsDay[] {
  const far = offNewYear(plus(g.eve, -EVE_FAR)), said = readDailyCal(), url = (k: string) => `${shareBase()}#/guonian?k=${k}&from=cal`;
  // 过节当天的有自己那条；有这张单子的每周都响，不再另说「离除夕还有 35 天」（N34i）
  const jobs = (weekly ?? []).map((x) => ({ ...x, date: offNewYear(x.date) })).filter((x) => x.date > today && !rows.some((r) => r.date === x.date));
  return [
    ...(!weekly && far > today && !mournYear(far, 100) ? [{ title: `离除夕还有 ${gap(g.eve, far)} 天`, date: far, morning: true, note: eveFar(!nianLocal()), url: url('far') }] : []),
    ...jobs.map((x): IcsDay => ({ ...x, morning: true, url: url('week') })),
    ...rows.map((s): IcsDay => ({ title: s.name, date: s.date, note: [rowSay(s, hours[s.date], eveHome(s.date)), book(s)].filter(Boolean).join('\n'), url: url(s.key), mark: `历|${s.name}|${s.date}`, ...(readAsk()[`历|${s.name}|${s.date}`] && gap(s.date, today) > ROUND_AHEAD[s.key] ? { ahead: ROUND_AHEAD[s.key] } : {}), ...(said?.eve && s.date <= said.to ? { quiet: true } : {}) })),
  ];
}
export const BEFORE: [EventId, string][] = [['titou', '理发'], ['banjia', '搬家'], ['chuxing', '出远门']];

/** 还要挑的那几件：搬完了的不再列搬家（16g-B）；做七没完的不推理发，自己定了的照写（N26-2）。 */
export const beforeOf = (today: string) => BEFORE.filter(([e]) => { const s = eventState(e, today); return !!s.next || !(e === 'banjia' ? s.rest : e === 'titou' && homeNow(today).sad?.(today)); });
/** 提醒里点名的：定好的、年前不用再剪的也不提。 */
export const beforeLeft = (at: string, eve: string): string[] => beforeOf(at).filter(([e]) => { const { next, last } = eventState(e, at); return !(next && next <= eve) && !(e === 'titou' && last && gap(eve, last) < 21); }).map(([, n]) => n);
export { justCut };
/** 列得下的那几天：理发列全，别的最多 4 天。 */
export const beforeTop = (e: EventId, xs: GoodDay[]) => topDays(xs, e === 'titou' ? 99 : 4);
/** 那天旁边写的一小句：「最近的，挑 11–13 点」。钟点没取到的只说白天有。 */
export const beforeSay = (d: GoodDay): string => (d.clock ? [d.note && d.note !== '最近、钟点好挑的' && noteSay(d.note), `挑 ${d.clock}`].filter(Boolean).join('，') : noteSay(d.note || '最近、钟点好挑的'));
/** 今天到除夕，三件事各有哪几天是上吉、次吉（services/goodDays.ts）；取不到就抛，页面写暂时查不到。 */
export const beforeDays = async (today: string, eve: string, jia: Jia): Promise<Partial<Record<EventId, GoodDay[]>> & { /** 年前没有好日子的，年后头一个是哪天 */ after?: Partial<Record<EventId, string>>; /** 那天还在初一到初五的，初六起再给一个 */ later?: Partial<Record<EventId, string>>; /** 年前没有好日子，可除夕当天能走（只因为冲「你」没列）：旁边写的那句 */ eveGo?: string; /** 今天合适的，还剩哪几点 */ now?: Partial<Record<EventId, string>> }> => {
  const cut = justCut(today), all = await goodDays(today, gap(eve, today) + 1, BEFORE.map(([e]) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; }));
  // 做七的日子、手术后养着的那半个月不列（N26g-3、10g-C）；忌日照列，旁边写一声
  // 今天只有几点能用的，照那句写，和「这一周」、选日子一样（盲审五 w46m-M6）
  const left = await Promise.all(BEFORE.filter(([e]) => all[e]?.some((x) => x.date === today && !/\d 点/.test(x.note))).map(async ([e]) => [e, leftOf(await clockAt(e, today), nowClock().h)] as const));
  // 每天挑几点：和选日子点开那天同一个钟点；那天已经写着只有几点能用的不另取
  const list = Object.fromEntries(BEFORE.map(([e]) => [e, all[e]?.filter((x) => !(x.sang && !/忌日$/.test(x.sang)) && !(e === 'titou' && (healing(x.date) || (cut && gap(x.date, cut) < 21))))])) as Partial<Record<EventId, GoodDay[]>>;
  const clocks = Promise.all(BEFORE.flatMap(([e]) => beforeTop(e, list[e] ?? []).filter((x) => !/\d 点/.test(x.note)).map(async (x) => { const h = await clockAt(e, x.date); if (h) x.clock = h; })));
  const { aheadDay } = await import('./ahead');
  // 先照选日子那一页的问法（从今天起往后找）：那边让开元宵这类俗忌，两处才是同一天（iPhone 免-18）；落在年前、初五以前的再从后面找
  const aheadOf = async (e: EventId, from: string) => { for (const at of [today, from]) { const x = await aheadDay(today, e, jia, at, undefined, true).catch(() => null), n = [x, x?.best].find((n) => n && n.d >= from && /吉/.test(n.t)); /* 头一天只是平平的，给后面头一个吉的 */ if (n) return n.d; } return ''; };
  const after = await Promise.all((['banjia', 'chuxing'] as const).filter((e) => all[e] && !all[e]!.length).map(async (e) => {
    const d = await aheadOf(e, plus(eve, e === 'banjia' ? 6 : 1)); // 初一到初五搬家公司不上班，家里也不兴搬
    return [e, d, d && gap(d, eve) < 6 ? await aheadOf(e, plus(eve, 6)) : ''] as const; // 「年后最近的是2月6日」就是大年初一，多半走不开（099-3）
  }));
  // 选日子没选「为谁办」时照列除夕（赶着回家的走那天），这里不能说得像没有（盲审五 w24m-1）；同一个接口、同一套入参
  const eveGo = all.chuxing && !all.chuxing.length && today < eve ? await fetchOften(eve, 1, [{ e: 'chuxing', ...(({ couple, zhu }) => ({ couple, zhu }))(pickDefaults('chuxing', jia, today)) }]).then((r) => ((t) => (t && /吉/.test(t.tier) && !t.none ? `是${t.tier}，${eveLate(eve) ? EVE_LATE : '赶着回家的选这天'}${t.only ? `，${noteSay(t.only)}` : ''}${dayGz(eve)[1] === hitsZhi('chuxing', today) ? '；只是冲你，介意的让开' : ''}` : ''))(r.days[0]?.tiers[0]), () => '') : '';
  await clocks;
  const of = (i: 1 | 2) => Object.fromEntries(after.flatMap((x) => (x[i] ? [[x[0], x[i]]] : [])));
  return { eveGo, after: of(1), later: of(2), now: Object.fromEntries(left.flatMap(([e, h]) => (h ? [[e, `今天还剩 ${h}`]] : []))), ...list };
};
