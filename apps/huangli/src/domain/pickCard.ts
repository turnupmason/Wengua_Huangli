// 选日子免费结论卡：几行能点的日子，第一行永远是等级最高里最早的一天。只排行，不碰判定；页面和测试同用。
import { bjLocal, CHIKOU } from './almanacShared';
import { goAnyway, ZANG_EV } from './calendarShare';
import { jieOn } from './lunarLite';
import { EVE_LATE, eveLate } from './callHome';
import { shyDay, weekOf, yearOf } from './familyDays';
import { LITTLE } from './homeSay';
import { isEve, yearEnd, type Near } from './nearBest';
import { MINNAN_ONLY } from './plain';
import { dayOnly, onlyBest } from './rank';
import type { Teaser, TeaserDay } from '../services/api';

export const qingSay = (alt?: string | null, year = '') => `这天是清明，民间少办喜事${alt ? `，介意的用${alt.slice(0, 4) === year ? '' : `${alt.slice(0, 4)}年`}${Number(alt.slice(5, 7))}月${Number(alt.slice(8))}日（周${'日一二三四五六'[new Date(`${alt}T12:00:00Z`).getUTCDay()]}）` : ''}`;

/** 单位、法院放假递不了的：放假、周末的好日子不推，先给上班日（官网按事页同一份）。 */
export const ONLY_WORK: ReadonlySet<string> = new Set(['shangren', 'shangshu', 'susong']);
/** 底下列着别的月份的日子：标题说一声往后头一个有的月份。later：服务器给的，列着 2 月、一月也有的，说一月（盲审四 v04f-1）。 */
/** top：那个月有上吉、这个月最好的不到上吉，不只说「也有」（盲审五 w01f-1）。 */
export const alsoSay = (days: string[], month: string, later?: string, top?: boolean, day?: string): string => {
  const m0 = days.map((d) => d.slice(0, 7)).filter((x) => x !== month).sort()[0];
  if (!m0) return '';
  const m = later && later < m0 ? later : m0, up = top && later && later <= m0, at = up && day ? day : `${m}-01`;
  return `，${yearOf(at, `${month}-28`)}${Number(at.slice(5, 7))}月${up && day ? `${Number(day.slice(8))}日` : ''}${up ? '有更好的' : '也有'}`; // 写出哪天，不叫人翻过去找（盲审六 x07m-11、x19m-3）；隔得远又跨年的写年份（x03m-6）
};

/** 哪些事用这张卡。丧事、日子改不了的（考试、看病）照原来的说法。 */
export const rowCard = (ev: string) => !ZANG_EV.has(ev) && ev !== 'kaoshi' && ev !== 'qiuyi';

/** pre：日子前面的话；tags：下面小字，头一样是「这是哪一天」，后面的接「也是……」。 */
export interface CardRow { day: TeaserDay; pre?: string; tags: string[]; /** 小字最后一句 */ note?: string; /** 名单里标「12月最好」的那天：为什么更好 */ star?: string }
/** 有农时的事，一年里多在哪几个月做（各地早晚差一两个月）：不在季节里的先翻到季节里（第十一次盲测：芒种前插秧荐 1 月 2 日）。 */
export const FARM: Partial<Record<string, number[]>> = { jingu: [3, 4, 5, 6], xiayang: [3, 4, 5, 6], zaihe: [4, 5, 6, 7], gehe: [5, 6, 7, 8, 9, 10, 11], zaizhong: [2, 3, 4, 5, 9, 10, 11], gemi: [4, 5, 6, 7, 8, 9], rucang: [6, 7, 8, 9, 10, 11] /* 盲审六 x50m-5 */ };
export interface CardOpts { /** 几点到是公司定的：不推钟点（盲审六 x55f-D1） */ noHour?: boolean; /** 出门是去玩：不拿除夕当「赶着回家的」荐 */ play?: boolean; /** 他说了哪几天、避开哪几天、几点的：标题写明照他说的数 */ cut?: boolean | { from: string; to: string }; /** 那天是家里的忌日、做七：不当「最近的周末」往上推（N37g-1） */ sang?: (d: string) => boolean; /** 月历上标着的好日子（会员）：有更早、一样好的，不写「最早」（盲审六 x16m-3） */ marks?: { date: string; tier: string; why: string }[]; /** 原来定的那天是凶日：不说「除了原定那天」，像原定的还更好（盲审六 x06f-6） */ awayBad?: boolean; /** 换日子：原来定的那天，没列也没数；头一行给这个月最好的那天 */ away?: string; /** 前一件办完才轮到的，从哪天找起（cutBefore 已去掉早的）：标题不报天数，数里有前面几天的 */ start?: string; /** 不当推荐的几天（services/ahead.ts skipDays）：冲办事的人、放假动不了工 */ skip?: readonly string[]; /** 那天为什么没推（卡上说一句）；给空的不说 */ skipWhy?: (d: string) => string; /** 回娘家：除夕、初一不推，嫁出去的那两天在婆家（N22f-5） */ niang?: boolean; /** 今天是「平」，只是钟点过了、没列（r22c-1） */ todayFlat?: boolean; /** 那天逢老说法大事避开的（杨公忌） */ avoid?: (d: string) => boolean; /** 这件事要看合伙人冲不冲：头一行那天冲到的，另列一天不冲的 */ pals?: true; /** 要请亲友来的（约饭摆酒） */ guest?: boolean; month: string; today: string; /** 等不了几个月的事（SOON_EV）从哪天数起：两周内没有好日子，就先给最近能办的那天，更好的排后面（N02-1） */ soon?: string; /** 几天里有好日子就不用先给「平」；出远门看一个月 */ soonDays?: number; /** 日子常由不得自己的（出远门）：这个月一天好的都没有，也先答这个月哪天好一点；除夕到初三不排第一（N18-B） */ must?: boolean; /** 入职：不上班的日子不列 */ onlyWork?: boolean; /** 搜「回老家」「过年回家」来的：年前那天排第一（r03-7） */ home?: boolean; /** 「搬」「走」「办」 */ verb?: string; /** 只有「平」时那天的小字 */ flatSay?: string; /** 宝宝的事：「满月」「百日」 */ kidMark?: string; /** 满月、百日是哪天 */ kidDay?: string; weekend: (d: string) => boolean; /** 从这天的提醒点进来的：排第一（N16-15） */ first?: string; /** 等着能洗头的：不等「最好的一天」，最早的好日子排第一（r10h-1） */ soonest?: boolean; /** 现在几点：今天已经过了的钟点不写 */ h?: number; /** 从哪天起列（刚剪过头发的，三周以后；装修开工的，搬家两个月后） */ since?: string; /** 那以前的月份怎么说 */ sinceSay?: string; /** 要对方上班的事才给：这天上不上班 */ office?: (d: string) => boolean }
const FLAT_SAY = '古书说法不一';
const good = (d?: { tier: string } | null) => !!d && /吉/.test(d.tier);
const rank = (d: { tier: string }) => ['上吉', '次吉', '平'].indexOf(d.tier);
const daysTo = (d: string, today: string) => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
/** 最近的好日子在这么多天以外，同一张卡另给「等不及的」一天（D-0042）。 */
export const FAR_DAYS = 45;

/** 车到了、合同约好了、报到、装机器、要出门：等不了几个月的。 */
export const SOON_EV = new Set(['chuxing', 'qiyue', 'shangren', 'shoucai', 'jiechu', 'anji', 'shangshu', 'namao', 'naquan']);
const SOON_DAYS = 14;
/** 出远门的「最近」：最早能走的那天，「平」也算；一个星期里就有好日子的，直接给好日子（和 nearBest 同一条，32k-1）。 */
const MUST_GAP = 7;
/** 那张卡怎么排，随事走的几样：首页、选日子、官网同一份。 */
export const cardBase = (e: string, from: string): Partial<CardOpts> => ({ ...(e === 'shangren' || e === 'kaoshi' ? { noHour: true } : {}), guest: ['yanke', 'manyue', 'bairi'].includes(e), ...(SOON_EV.has(e) ? { soon: from } : {}), ...(e === 'chuxing' ? { must: true } : {}), ...(ONLY_WORK.has(e) ? { onlyWork: true } : {}), ...(LITTLE.has(e as never) || (goAnyway(e) && e !== 'chuxing' /* 出远门正是杨公忌要避的 */) ? {} : { avoid: (d: string) => !!shyDay(d) }) /* 逢杨公忌、四离四绝的不当头一个推：首页「接着看」和选日子同一份（N24g-4） */ });
/** 能用的钟点都在天亮前（「只有 5–7 点能用」）。 */
const dark = (d: TeaserDay): boolean => ((xs) => !!xs.length && xs.every(([, , b]) => +b <= 7))([...(d.late ?? '').matchAll(/(\d+)(?::\d+)?–(\d+)/g)]);
/** 等不了的事，好日子还远（far）时，头一个答案给不给最近能办的那天（wait）：官网按月页用，和卡上头一行同一个条件。 */
export const soonFirst = (e: string, from: string, far?: { date: string }, wait?: { date: string }): boolean => { const o = cardBase(e, from), n = o.soonDays ?? SOON_DAYS; return !!o.soon && !!far && !!wait && (o.must ? daysTo(far.date, wait.date) > MUST_GAP : daysTo(far.date, from) > n && daysTo(wait.date, from) <= n); };

/** 后面月份头一个好日子只有一两个钟点能用（或好钟点都和新人不合，w28m-2）、同一等的最好那天不缩：先说最好那天。官网按月页同一条。 */
export const fullFirst = (t: { best?: TeaserDay; lead?: TeaserDay }): boolean => good(t.best) && !!(t.lead?.late || t.lead?.nh) && !t.best!.late && !t.best!.nh && t.best!.date !== t.lead.date && rank(t.best!) <= rank(t.lead);

/** 接着办的事（提车以后上牌）从前一件的第二天起找：早于 start 的一样都不列（N02f-1）。服务器只答从今天起的，剩几天好日子数不出来，top 只当有没有用。 */
export function cutBefore(t: Teaser, start: string | ((d: string) => boolean) /* 哪些天留着：按岁数不能做寿材的整天去掉（盲审六 x11m-1） */): Teaser {
  const keep = typeof start === 'string' ? (d: string) => d >= start : start, here = (d?: { date: string } | null) => typeof start === 'string' || d?.date.slice(0, 7) === t.best?.date.slice(0, 7);
  const ok = <D extends { date: string }>(d?: D | null) => (d && keep(d.date) ? d : undefined);
  const days = t.days?.filter((d) => keep(d.date)), alt = ok(t.alt), lead = ok(t.lead) ?? alt, first = ok(t.best) ?? lead ?? days?.[0], sp = t.spring, yr = t.year;
  const near = ok(t.near), weekend = ok(t.weekend), office = ok(t.office);
  return {
    ...t, ...(t.sang ? { sang: t.sang.filter(keep) } : {}), alt, lead, near, weekend, office, passed: ok(t.passed), least: ok(t.least), best: first && { ...first, ties: 1, before: (first as Teaser['best'])!.before?.filter((d) => keep(d.date)) }, top: [first, near, weekend, office].some((d) => good(d) && here(d)) ? t.top : 0, ...(days ? { days, flat: days.length } : {}),
    ...(sp ? { spring: { before: ok(sp.before) ?? null, after: ok(sp.after) ?? null } } : {}),
    ...(yr ? { year: { ...yr, near: ok(yr.near), wait: ok(yr.wait), weekend: ok(yr.weekend), office: ok(yr.office), before: ok(yr.before), lead: ok(yr.lead), passed: ok(yr.passed) } } : {}),
  };
}

/** 点到不好的那天「换到」哪天：平常就是卡上头一行；等不了的事，这个月没有好日子、下一个还远的，给这天后面两周里能办的（N02-4）。免费、会员同一份。 */
export const swapDay = (t: Teaser, o: CardOpts, first: TeaserDay | undefined, d: string): TeaserDay | undefined => {
  if (!o.soon || !first || (good(first) ? first.date.startsWith(o.month) || daysTo(first.date, d) <= SOON_DAYS : first.date > d)) return first;
  const xs = (t.days ?? []).filter((x) => x.date > d && daysTo(x.date, d) <= SOON_DAYS && !o.skip?.includes(x.date) && (!o.onlyWork || !o.office || o.office(x.date)));
  const ys = xs.filter((x) => !o.avoid?.(x.date)), zs = ys.length ? ys : xs;
  return zs.find((x) => o.office?.(x.date)) ?? zs[0] ?? first;
};

/** 点的这天后面、和 top 一样好的：先给「最好的一天」，再给 top；top 在前面的（请客的不论）先周末，要对方上班的先上班日；都在前面的给最好的一天；最好的就是今天，后面差一点的也行，不叫人换到今天。免费、会员同一份。 */
export const laterDay = (rows: CardRow[], top: { date: string; tier: string }, d: string, o: CardOpts): CardRow | undefined => {
  const same = rows.filter((c) => c.day.tier === top.tier), late = same.filter((c) => c.day.date > d), of = (xs: CardRow[]) => xs.find((c) => c.tags.some((t) => /^(?:除了原定那天，)?(本|\d+)月最好的一天$/.test(t)));
  return of(late) ?? (top.date > d && !o.guest ? late.find((c) => c.day.date === top.date) : late.find((c) => (o.office ?? o.weekend)(c.day.date))) ?? late[0] ?? (top.date === o.today ? rows.find((c) => c.day.date !== o.today && good(c.day)) : undefined) ?? of(same);
};

/** 头一行逢鬼月、中元的，「换到」给后面不逢的好日子；没有的照旧（会员那边同样让开）。 */
export const offGhost = (rows: CardRow[]): CardRow[] => { const g = (c?: CardRow) => /鬼月|中元/.test(c?.day.sj ?? ''), ok = rows.filter((c) => good(c.day) && !g(c)).sort((a, b) => rank(a.day) - rank(b.day) || a.day.date.localeCompare(b.day.date)); return g(rows[0]) && ok.length ? ok : rows; };

type OverDay = { date: string; tier: string; sj?: string; nh?: true };
/** 因老讲究让开的更早几天（头一天是哪天、逢什么，另外两天只报日子）：卡上和「最近的好日子」后面同一句。 */
export const overNote = ([v, ...vs]: OverDay[], at: { date: string; tier: string }, today: string): string => `更早的${yearOf(v!.date, today)}${Number(v!.date.slice(5, 7))}月${Number(v!.date.slice(8))}日（${weekOf(v!.date)}）${v!.tier === at.tier ? '也' : ''}是${v!.tier}，${!v!.sj ? '也能用' : /闽台/.test(v!.sj) ? MINNAN_ONLY /* 「披麻日」这类名字在「为什么」里（14g-D） */ : `逢${v!.sj.replace(/^农历七月（鬼月）$/, '农历七月，民间多不办喜事').replace(/（[^）]*）/g, '')}，不讲究的也能用`}${v!.nh ? '，只是好钟点都和新人不太合' /* 盲审七 y03m-9 */ : ''}${((l) => (l.length ? `；${l.join('、')}也逢老讲究，不讲究的照用` : ''))(vs.filter((d) => d.date < at.date).slice(0, 2).map((d) => `${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`))}`;
/** 全部能列的，按要紧的先后；页面头两行放在外面（和等待时一样高，月历不跳），其余收进「为什么」里。 */
export function cardRows(t: Teaser, o: CardOpts): CardRow[] {
  const now = o.month === o.today.slice(0, 7), cutIn = o.since?.startsWith(o.month) ? `${Number(o.month.slice(5))}月${Number(o.since.slice(8))}日以后` : '' /* 刚剪过头的，前面还有好日子（盲审五 w25f-7） */, mw = now ? '本月' : `${Number(o.month.slice(5))}月`, yr = t.year;
  const rows: CardRow[] = [];
  const free = (d: { date: string }) => !o.skip?.includes(d.date);
  const okDay = (d?: { date: string } | null) => !!d && (!o.onlyWork || !o.office || o.office(d.date));
  const add = (day: TeaserDay | null | undefined, tag: string, pre?: string) => {
    if (!day || !okDay(day) || (o.kidDay && rows.length && daysTo(day.date, o.kidDay) > 30) /* 页上写着最多看到那天后 30 天（盲审四 v02m-10） */) return;
    const at = rows.find((r) => r.day.date === day.date);
    if (!at) rows.push({ day: o.noHour ? { ...day, hour: undefined, late: undefined, nh: undefined } : day, tags: [tag], ...(pre ? { pre } : {}) });
    else if (!at.tags.some((x) => x.endsWith(tag)) /* 「除了原定那天，1月最好的一天」后面不再说一遍 */) at.tags.push(tag);
  };
  const lead = t.lead ?? yr?.lead, before = t.spring?.before ?? yr?.before, near = t.near ?? yr?.near;
  const wks = [t.weekend, yr?.weekend].filter((d) => !d || !o.sang?.(d.date)), wk = wks.find(good) ?? wks[0];
  const sooner = (d?: { date: string; tier: string } | null) => !!lead && good(d) && d!.date < lead.date;
  const far = !!t.lead && !now; // 翻到后面的月份：更早的月份也许就有，不说「最近」
  const eveTag = before?.tier === '平' && [near, t.best, lead].some((d) => good(d) && d!.date < before.date) ? '年前离过年最近能走的' : '年前最好的一天'; // 前头有上吉，自己是「平」的不叫最好（盲审六 x18m-4）
  if (o.home) add(before, eveTag);
  // 往后两周里没有好日子的：头一个答案是最近能办的那天
  const byDay = (a: TeaserDay, b: TeaserDay) => a.date.localeCompare(b.date);
  const g0 = [near, lead, before, ...(o.onlyWork ? [t.office, yr?.office] : [])].filter((d): d is TeaserDay => good(d) && okDay(d)).sort(byDay)[0]; // 最近的好日子，只能是最早的那个（N12-H）
  const flats = (t.days ?? []).filter((d) => d.tier === '平' && !!g0 && d.date < g0.date && okDay(d) && free(d));
  const work = o.office && flats.find((d) => o.office!(d.date)); // 平的也先给上班日：元旦、周六没人签合同（r34-C）
  const soon0 = o.must && !o.home && g0 ? [...flats, yr?.wait].filter((d): d is TeaserDay => !!d && daysTo(g0.date, d.date) > MUST_GAP).sort(byDay)[0] : o.soon?.startsWith(o.month) && g0 && daysTo(g0.date, o.soon) > (o.soonDays ?? SOON_DAYS) ? [flats.find((d) => o.office?.(d.date)) ?? flats[0], yr?.wait].filter((d): d is TeaserDay => !!d).filter(okDay).sort((a, b) => byDay(a, b) || Number(!a.hour) - Number(!b.hour))[0] : undefined;
  const soon1 = soon0 && work && !o.office!(soon0.date) && daysTo(work.date, o.soon!) <= (o.soonDays ?? SOON_DAYS) ? work : soon0;
  // 同是「平」，逢杨公忌这类的，隔两三天就有不逢的，先给不逢的（r20c-5）
  const soon = soon1 && o.avoid?.(soon1.date) ? flats.find((d) => !o.avoid!(d.date) && d.date > soon1.date && daysTo(d.date, soon1.date) <= (o.must ? MUST_GAP : 3) && (!o.office || o.office(d.date) === o.office(soon1.date))) ?? soon1 : soon1;
  const first2 = !!soon && ((o.must && !o.home) || daysTo(soon.date, o.soon!) <= (o.soonDays ?? SOON_DAYS));
  const nearTag = o.kidMark ? (near?.date === o.kidDay ? `${o.kidMark}当天` : `${o.kidMark}后最近的好日子`) : `${far && t.near ? `${cutIn || mw}最早` : '最近'}的好日子`;
  // 更近的那天一样是「平」、只因不上班没推的，说出来，不然「最近」和月历打架（盲审四 v06f-3）
  const offNear = (d?: TeaserDay) => { const x = d && o.office?.(d.date) ? flats.find((f) => f.date < d.date && !o.office!(f.date))?.date ?? d.shut : undefined, r = x && rows.find((q) => q.day.date === d!.date); if (r) r.note ??= `${Number(x!.slice(5, 7))}月${Number(x!.slice(8))}日更近，也是平，那天不上班，多半办不了`;
    // 今天也是平、只因冲合伙人这类没推的，说一声（盲审五 w07m-5：只解释了 1月1日，没说为什么跳过今天）
    const t0 = d && d.date > o.today && t.days?.find((f) => f.date === o.today && f.tier === '平' && !free(f)), w0 = t0 && o.skipWhy?.(o.today), q0 = w0 && rows.find((q) => q.day.date === d!.date);
    if (q0) q0.note = [`今天也是平，${w0}，先不推`, q0.note].filter(Boolean).join('；'); };
  if (first2) {
    add(soon, o.must ? '最近能走的，不好不坏，照常走' : '最近能办的，不好不坏，照常去办');
    offNear(soon);
    add(g0, '最近的好日子', '更好的：');
  } else if (sooner(before)) add(before, eveTag);
  // 后面月份最早的就是最好的那天，只说「最好的一天」；换日子时头一行给这个月最好的那天，和会员列表、按月页同一天（r12d-2）
  // 后面月份头一个好日子只有一两个钟点能用、同一等的最好那天不缩：先说最好那天（盲审五 w25f-1）
  if (far && !o.away && fullFirst(t)) add(t.best, `${mw}最好的一天`);
  if (o.away && good(t.best)) add(t.best, o.away.startsWith(o.month) && !o.awayBad ? `除了原定那天，${mw}最好的一天` : `${mw}最好的一天`);
  else if (!far || lead!.date !== t.best?.date || sooner(before)) add(lead, sooner(before) ? '年后头一个好日子' : [near, t.best, wk].some((d) => sooner(d) && okDay(d) && (far || rank(d!) > rank(lead!)) /* 更早的那天不比它差，不叫「更好的」 */) ? (far && ![near, t.best, wk].some((d) => sooner(d) && okDay(d) && d!.tier === lead!.tier) /* 前面有同一等的，不说「最早」（r12c-1） */ ? `${cutIn || mw}最早的${lead?.tier}日子` : '更好的一天' /* 「最近」留给更早的那行（N04-10） */) : `${far ? `${cutIn || mw}最早` : '最近'}的好日子`);
  else add(t.best, `${mw}最好的一天`);
  if (o.pals) add(t.alt, '不冲合伙人的');
  // 请客的多半只有周末凑得齐人，周末那天不收进「还有几天」里（N19-2）
  // 最好那天自己就在周末的，服务器不另给「周末」那天：一起比，不在 21日上吉前头荐 20日平（盲审四 v12m-2）
  const gw = [t.best, lead, near, wk].filter((d): d is TeaserDay => good(d) && o.weekend(d!.date) && !o.sang?.(d!.date)).sort(byDay)[0];
  const wk0 = o.guest && !(rows[0] && o.weekend(rows[0].day.date)) ? (t.days ?? []).find((d) => d.tier === '平' && o.weekend(d.date) && free(d) && !(o.kidMark && yearEnd('', d.date)) /* 订酒席订到大年初一（盲审四 v12m-2） */ && (!gw || daysTo(gw.date, d.date) > 21)) : undefined;
  add(wk0, '最近能办的周末'); // 好日子的周末还要等三周以上的，先给近处能办的周末（16g-C：谁等到三月）
  if (o.guest && gw && !(rows[0] && o.weekend(rows[0].day.date))) add(gw, `${far && gw.date.startsWith(o.month) ? `${cutIn || mw}最早` : '最近'}的周末好日子`);
  // 年前年后、要上班日办的，比「这个月就要办」更要紧，跟在第一行后面
  add(before, eveTag);
  add(t.spring?.after, '年后最好的一天');
  if (nearUp(t, o) && rows.length < 2) add(near, nearTag); // 近处有次吉、后面有更好的：两天都摆出来
  // 好日子还早的，紧跟着给最近能办的（房租、合同等不起，L06-1、r16-3）
  const wait = yr?.wait && !o.kidMark && (now || !t.best) && good(near) && ((daysTo(near!.date, o.today) > FAR_DAYS && daysTo(near!.date, yr.wait.date) > MUST_GAP /* 只早三天的不叫「等不及的」 */) || (!t.best && daysTo(yr.wait.date, o.today) <= SOON_DAYS && daysTo(near!.date, yr.wait.date) > SOON_DAYS) /* 月底了，好日子在一个月后、眼前几天就有能办的（盲审五 w06f-4） */) && !sooner(before) && !first2 ? yr.wait : undefined;
  // 上面已经有更早的好日子：这天不是给等不及的人的；那天逢鬼月、中元的，写明是给要避开的人（盲审七 y29f-2）
  const wait1 = wait && work && !o.office!(wait.date) ? work : wait, early = wait1 && [...rows.map((r) => r.day), t.best, lead].find((d) => good(d) && d!.date < wait1.date);
  if (!early) { add(wait1, '最近能办的，不好不坏，照常办也行', '等不及的：'); offNear(wait1); }
  else if (/农历七月|鬼月|中元/.test(early.sj ?? '') && !/农历七月|鬼月|中元/.test((wait1 as TeaserDay).sj ?? '')) add(wait1, '不好不坏，照常办也行', '想避开鬼月的：');
  const first = rows[0]?.day ?? t.best ?? (o.onlyWork ? near : undefined) /* 最近那天是周日、面试不推的，也要接着找上班日（r22e-1：点了什么都不出来） */;
  const od = t.office ?? yr?.office, soonWork = od && o.office && daysTo(od.date, o.today) > 14 ? (t.days ?? []).find((d) => d.tier === '平' && d.date < od.date && o.office!(d.date) && free(d) && !o.avoid?.(d.date)) : undefined; // 过户、签约等不了两个月（r09-A2）
  // 更近的上班日也是「平」、只因逢杨公忌没推的，说出来：不叫「最近」（2026-12-26 走查：29日也能签，写着「最近这天 30日」）
  const shy = soonWork && (t.days ?? []).find((d) => d.tier === '平' && d.date < soonWork.date && o.office!(d.date) && free(d) && o.avoid?.(d.date));
  if (o.office && first && !o.office(first.date)) { add(soonWork, `要上班日办的，${shy ? '先看' : '最近'}这天，不好不坏`); const at = shy && rows.find((r) => r.day.date === soonWork.date); if (at && shy) at.note ??= `${Number(shy.date.slice(5, 7))}月${Number(shy.date.slice(8))}日更近，也能${o.verb ?? '办'}，只是逢杨公忌`; add(od, soonWork ? '要上班日办的，更好的这天' : '要上班日办的选这天'); }
  // 逢杨公忌的那天，已经有一样好、不逢的就不再摆出来（r05e-4）
  if (good(t.best) && !(o.avoid?.(t.best!.date) && rows[0]?.day.tier === t.best!.tier && !o.avoid(rows[0].day.date))) add(t.best, `${mw}最好的一天`);
  else if (!wait && !first2 && (!t.best || (free(t.best) /* 冲他的「平」不推（N24f-2） */ && !rows.some((r) => r.day.date === t.best!.date) /* 上面说过「不好不坏」了 */))) add(t.best && o.office && !o.office(t.best.date) ? (t.days ?? []).find((d) => d.tier === t.best!.tier && d.date.startsWith(o.month) && d.date >= o.today && o.office!(d.date) && free(d) && !o.avoid?.(d.date)) ?? t.best : t.best /* 要对方上班的，周六、上班日一样是平的给上班日，和月历圈的、「换成」那颗钮同一天（盲审六 x26m-4） */, o.flatSay ?? FLAT_SAY, lead || !yr /* 往后的还没查到，先这么写，查到了不跳字 */ ? `${now ? '这个月' : mw}就要${o.verb ?? '办'}：` : '');
  if (good(near) && near!.date !== lead?.date) add(near, good(rows[0]?.day) && near!.date > rows[0].day.date ? '再往后的好日子' : nearTag); // 「最近」只留真最近的那个（N04-10）
  if (!o.office && !rows.slice(0, 2).some((r) => good(r.day) && o.weekend(r.day.date)) && !(rows[0] && wk && daysTo(wk.date, rows[0].day.date) > 120 /* 开池塘 4月2日，旁边不摆 10月30日 */)) add(wk, good(wk) ? `${far && wk === t.weekend ? `${cutIn || mw}最早` : '最近'}的周末好日子` : '最近能办的周末');
  if (!rows.length && near?.tier === '平') add(near, '最近能办的，不好不坏，照常办也行'); // 一年里都没有好日子的，先给能办的，不先给凶日
  if (!rows.length) add(yr?.next, '一年里没有，往后最早能办的一天');
  if (!rows.length) add(t.least, /凶/.test(t.least?.tier ?? '') ? '这个月都不宜，凶得最轻的一天' : '这个月相对好一点的'); // 大凶还叫「好一点」，急着开工的会当真（盲审五 w57m-5）
  if (!rows.length && yr) add(t.best, o.flatSay ?? FLAT_SAY); // 往后一年也没有别的，才给让开的那天
  if (o.must && !o.home) {
    // 除夕不当头一个，可也不能不说：赶着回家的，走的就是那天（r09-A1，和过年安排、月历同一天）
    const eve = rows.find((r) => isEve(r.day.date) && good(r.day));
    rows.sort((a, b) => Number(yearEnd('', a.day.date)) - Number(yearEnd('', b.day.date)));
    if (eve && o.play && rows.length > 1) rows.splice(rows.indexOf(eve), 1);
    else if (eve && rows[0] !== eve) { rows.splice(rows.indexOf(eve), 1); rows.splice(1, 0, { day: eve.day, tags: [eveLate(eve.day.date) ? `除夕那天，${EVE_LATE}` : '除夕那天，赶着回家的选这天'] }); }
    const least = [...(t.days ?? []).filter((d) => d.tier === '平' && d.date.startsWith(o.month)).sort(byDay), t.best, t.least].find((d) => !!d && free(d));
    if (now && !t.top && least?.date.startsWith(o.month) && !first2) rows.splice(0, rows.length, { day: least, tags: [least.tier === '平' && !(least as TeaserDay).hour ? '这个月能走的，不好不坏，照常走' : '这个月非走不可的，这天比别的好些'], ...(o.todayFlat && least.date > o.today ? { note: '今天是平，只是好钟点过了；定了今天走的照常走' } : {}) }, ...rows.filter((r) => r.day.date !== least.date));
  }
  // 翻到后面的月份，那个月没有好日子的：先列当月能走的，别的月份排后面（r35-C：问 1 月，头一行给 2 月）
  const flat = o.must && !o.home && !now && !t.top ? (t.days ?? []).filter((d) => d.tier === '平' && d.date.startsWith(o.month) && free(d)).sort((a, b) => /* 只有天亮前能走的不往后挪，卡上写明钟点：和站在当天看、下一趟同一天（D-0047 第 197、228 条） */ Number(!!o.avoid?.(a.date)) - Number(!!o.avoid?.(b.date)) /* 逢杨公忌的排后面 */ || byDay(a, b)) : [];
  if (flat.length) rows.splice(0, rows.length, { day: flat[0], tags: [`${mw}能走的，不好不坏`], ...(flat.slice(1).some((d) => !dark(d)) ? { note: `${flat.slice(1).filter((d) => !dark(d)).slice(0, 2).map((d) => `${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`).join('、')}也能走` } : {}) }, ...rows.filter((r) => !flat.includes(r.day) && r.day.date !== flat[0].date).map((r) => (r.pre ? { ...r, pre: undefined } : r)));
  // 头一行是「平」的，当月往后还有哪几天能走，也说一声（32i-3、32k-5）
  if (now && o.must && !o.home && rows[0]?.day.tier === '平' && !rows[0].note) { const more = (t.days ?? []).filter((d) => d.tier === '平' && d.date > rows[0].day.date && free(d) && !dark(d) && !o.avoid?.(d.date) && !rows.some((r) => r.day.date === d.date)).sort(byDay).slice(0, 2); if (more.length) rows[0] = { ...rows[0], note: `${more.map((d) => `${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`).join('、')}也能走` }; }
  if (o.niang) { const keep = rows.filter((r) => !isEve(r.day.date) && !isEve(new Date(Date.parse(r.day.date) - 864e5).toISOString().slice(0, 10))); if (keep.length) rows.splice(0, rows.length, ...keep); rows[0] = { ...rows[0], note: rows[0].note ?? '老习俗多在正月初二回娘家，照那天回就好' }; }
  // 除夕那行收进「为什么」里的，在露着的那行下面说一句
  const eveIn = o.must && !o.home && !o.niang ? rows.findIndex((r) => isEve(r.day.date) && good(r.day)) : -1;
  if (eveIn > 1) rows[1].note = ((d, late) => `${late ? '' : '赶着回家的，'}${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日除夕也是${d.tier}${late ? `；${EVE_LATE}` : ''}`)(rows[eveIn].day, eveLate(rows[eveIn].day.date));
  // 上班的人多等周末：露着的两行都不是周末，后面有周末好日子的，提到第二行（p16c-2 搬家；L01h-4 理发：1月23日周六折在里面）。要对方上班的、赶路的不算
  const sat = !rows[1]?.pre /* 「等不及的」那天更要紧 */ && !o.office && !o.must && !o.kidMark && !o.away && !rows.slice(0, 2).some((r) => o.weekend(r.day.date)) ? rows.findIndex((r) => good(r.day) && o.weekend(r.day.date) && daysTo(r.day.date, rows[0].day.date) <= 60 /* 等一年半的周末不往前提 */) : -1;
  if (sat > 1) rows.splice(1, 0, ...rows.splice(sat, 1));
  // 同一等里有不逢杨公忌的，先给那天（r05-32-1）
  const dodge = rows[0] && good(rows[0].day) && o.avoid?.(rows[0].day.date) ? rows.findIndex((r) => r.day.tier === rows[0].day.tier && !o.avoid!(r.day.date)) : -1;
  if (dodge > 0) rows.unshift(...rows.splice(dodge, 1));
  // 已经有不逢杨公忌的好日子，后面逢忌的不再摆（r05e-4：一边叫人避开一边又推）；它自己更好的照摆
  if (rows[0] && good(rows[0].day) && o.avoid && !o.avoid(rows[0].day.date)) rows.splice(1, rows.length, ...rows.slice(1).filter((r) => !o.avoid!(r.day.date) || (r.day.tier === '上吉' && rows[0].day.tier !== '上吉')));
  // 换日子只荐一天：签约这类要对方上班的，一样好的先给上班日（和会员同一天）
  const shift = o.away && o.office && rows[0] ? rows.findIndex((r) => r.day.tier === rows[0].day.tier && o.office!(r.day.date)) : -1;
  if (shift > 0) rows.unshift({ day: rows.splice(shift, 1)[0].day, tags: [`${mw}上班日里最好的一天`] });
  // 一样好的两天，上班时间有好钟点的先荐（r31h-3）
  if (o.office && rows[1] && !rows[0].day.hour && rows[1].day.hour && rows[1].day.tier === rows[0].day.tier && o.office(rows[1].day.date) && !rows[1].pre && !rows[0].pre) rows.splice(0, 2, rows[1], rows[0]);
  if (o.soonest) rows.sort((a, b) => Number(good(b.day)) - Number(good(a.day)) || byDay(a.day, b.day));
  // 头一个荐的仍逢杨公忌这类、往后一个星期里另有一样好的（多半在下个月）：换成那天（services/ahead.ts dodged）
  if (t.dodge && rows[0] && o.avoid?.(rows[0].day.date)) rows.splice(0, rows.length, { day: t.dodge, tags: [good(t.dodge) ? '最近的好日子' : rows[0].tags[0].replace(/^这个月/, '最近')] }, ...rows.slice(1).filter((r) => r.day.date !== t.dodge!.date));
  if (o.first) rows.sort((a, b) => Number(b.day.date === o.first) - Number(a.day.date === o.first));
  // 前面有一天因俗忌让开的，在最近那天下面照实说（r11-B1：7 月页说最近是明年 1 月，8 月页又有好日子）
  const [v, ...vs] = yr?.over && !(o.must && isEve(yr.over.date)) ? [yr.over, ...(yr.over.more ?? [])].filter((d) => d.date.slice(0, 7) !== o.month && !rows.some((r) => r.day.date === d.date)) : [], at = v && !o.kidMark ? rows.find((r) => r.day.date > v.date && good(r.day)) : undefined;
  if (at) at.note = overNote([v!, ...vs], at.day, o.today);
  if (at) at.tags = at.tags.map((x) => x.replace(/^(最近的好日子|再往后的好日子)$/, '$1（老讲究轻一些的）') /* 放在后头，一开口先说是哪一天（盲审六 x04f-9） */) /* 让开的只是更重的那几样，不是一条都没有（盲审三 t24m-2） */ /* 下面就写着更早的，不能只叫「最近」（盲审二 s25m-4、s03m-4） */;
  // 这个月更早的好日子没推的（元旦师傅放假、冲他），说一声：天数里算了它，不说就像漏了（N24g-4）
  // 排在后面、可等级更高的也说（2026-12-25：定了考试的 3月6日上吉让开了，下面只见 3月4日次吉）
  const p = t.passed ?? yr?.passed, top = (t.lead ?? yr?.lead ?? t.best)?.date, pr = p && o.skipWhy?.(p.date) && !rows.some((r) => r.day.date === p.date) ? [rows.find((r) => r.day.date === top), rows[0]].find((r) => r && !r.note) : undefined;
  const goneSay = (r: CardRow, d: { date: string; tier: string }) => `${d.date < r.day.date ? '更早的' : ''}${yearOf(d.date, o.today)}${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日（${weekOf(d.date)}）${d.tier === r.day.tier ? '也' : ''}是${d.tier}，${o.skipWhy!(d.date)}`;
  if (pr) pr.note = goneSay(pr, p!);
  // 「最近的周末好日子」前头还有一个周末，因他那天有事没推的，也说（盲审三 t22m-1）
  const wg = wk?.gone, wr = wg && wg.date !== p?.date && (!o.start || wg.date >= o.start) && o.skipWhy?.(wg.date) ? rows.find((r) => r.day.date === wk!.date && !r.note) : undefined;
  if (wr) wr.note = goneSay(wr, wg!);
  // 更早还有一样好的（多半当天交节，排在后面）：这天不叫「最近」，写明更早的是哪天、差在哪（盲审四 v29m-2：3月12日、3月5日都叫「最近的好日子」）
  rows.forEach((r, i) => {
    if (!/^(最近的好日子|更好的一天)$/.test(r.tags[0]) || !good(r.day)) return;
    const x = [near, ...wks, ...rows.map((q) => q.day)].filter((d): d is TeaserDay => good(d) && d!.date < r.day.date && rank(d!) <= rank(r.day) && free(d!) && okDay(d) && !o.avoid?.(d!.date)).sort(byDay)[0];
    if (!x || (r.tags[0] === '更好的一天' && rows.slice(0, i).some((q) => q.day.date === x.date))) return;
    const jie = jieOn(x.date);
    rows[i] = { ...r, tags: [jie ? '不碰交节的好日子' : '好日子', ...r.tags.slice(1)], note: r.note ?? `${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日更早，也是${x.tier}${jie ? `，只是当天交${jie}` : ''}` };
  });
  // 「3月最早的周末好日子，也是3月最早的好日子」：前头还有好日子的，后半句不说（盲审六 x26m-3）
  rows.forEach((r, i) => { if (r.tags.slice(1).some((x) => x.endsWith('月最早的好日子')) && [t.passed, yr?.passed, ...(t.days ?? []), ...(o.marks ?? [])].some((d) => good(d) && d!.date.startsWith(o.month) && d!.date < r.day.date)) rows[i] = { ...r, tags: r.tags.filter((x, k) => !k || !x.endsWith('月最早的好日子')) }; });
  rows.forEach((r, i) => {
    const x = r.tags[0]?.endsWith('月最早的好日子') ? o.marks?.find((d) => d.date.startsWith(o.month) && d.date < r.day.date && free(d) && good(d) && rank(d) <= rank(r.day)) : undefined;
    if (x) rows[i] = { ...r, tags: [r.tags[0].replace('最早的', '的'), ...r.tags.slice(1)], note: r.note ?? `${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日更早，也是${x.tier}${x.why ? `，只是逢${x.why}` : ''}` };
  });
  // 排到头一行了还叫「更好的一天」，上面没有可比的（16g-C）
  if (rows[0]?.tags[0] === '更好的一天' && rows[0].tags.length > 1) rows[0] = { ...rows[0], tags: rows[0].tags.slice(1) };
  // 他说的那几天里没有能办的：离得最近的那天排头一行，和上面那句说的是同一天（第十轮盲测：上面说 1月5日，下面荐 1月23日）
  // 翻到后面的月份：更早的月份也许就有，只说「2月以后最近的」（N35-4）；问了哪天的也一样（盲审六 x27m-6）
  const later = (xs: CardRow[]) => (now ? xs : xs.map((r) => ({ ...r, tags: r.tags.map((x) => x.replace(/^最近/, `${mw}起最近`)) })));
  if (t.out) { const w = rows.find((r) => r.day.date === t.out!.date); return [{ day: w?.day ?? t.out, tags: [`离你说的${good(t.out) ? '日子最近的好日子' /* 「离你说的最近的好日子」断不开（盲审六 x29m-5） */ : `最近，不好不坏，能${o.verb ?? '办'}`}`], ...(w?.note ? { note: w.note } : {}) }, ...later(rows.filter((r) => r !== w && (!r.pre || /更好/.test(r.pre))))]; }
  return later(rows);
}
const BEST_TAG = /^(?:除了原定那天，)?(本|\d+)月最好的一天$/;
/**
 * 会员的名单里标「12月最好」的那天（stars，一样好的可能几天）不是头一行的，提到第二行，写上名单里的叫法和好在哪；头一行同一等里差在哪（lag）也说一声。
 * 名单标的和服务器给的「最好的一天」不是同一天（合伙人、床位这类只在页面上排）时照名单，只留一个「最好」。
 */
export function withStar(rows: CardRow[], stars: { day: TeaserDay; why: string }[], word: string, lag = ''): CardRow[] {
  const isStar = (r?: CardRow) => stars.find((s) => s.day.date === r?.day.date);
  if (!rows.length || !stars.length || isStar(rows[0])) return rows;
  const old = rows.find((r, i) => i && isStar(r)), s = isStar(old) ?? stars[0];
  const tags = old?.tags.some((x) => BEST_TAG.test(x)) ? old.tags : [`${word}的一天`, ...(old?.tags ?? [])];
  const [first, ...rest] = rows.filter((r) => r !== old).map((r) => (r.tags.some((x) => BEST_TAG.test(x)) ? { ...r, tags: r.tags.filter((x) => !BEST_TAG.test(x)) } : r)).filter((r, i) => !i || r.tags.length);
  const at = rest[0]?.pre && rows[1] !== old ? 1 : 0; // 「更好的：」「等不及的：」紧跟头一行，不拆开
  rest.splice(at, 0, { ...old, day: old?.day ?? s.day, tags, star: s.why, ...(s.why ? { pre: `${word}：` } : {}) });
  return [{ ...first, tags: first.tags.length ? first.tags : [word.replace(/最好$/, `最早的${first.day.tier}日子`)], ...(lag ? { note: [first.note, `${lag}，介意的看下面`].filter(Boolean).join('。') } : {}) }, ...rest];
}
/**
 * 卡上头两行那两天，早的在前：首页「接着看」、标题「最近 1月15日，更好的 1月23日」都从这里取（16-K、N11-h、N12-H），不另挑。
 * 早的那天不上班、另有上班日的，后一天写「上班日」。
 */
export function nearBetter(t: Teaser, o: CardOpts): Near | undefined {
  // 哪件事都不推凶日：「这个月相对好一点的」也可能是凶（r22d-1：这天凶，又叫人换到这天）；有别的可推时的除夕到初三，不当「最近的好日子」推（N18-B）
  const ok = cardRows(t, o).filter((r) => !/凶/.test(r.day.tier)), pick = ok.filter((r) => !o.must || o.home || !yearEnd('', r.day.date));
  const eve = o.must && !o.home ? ok.find((r) => isEve(r.day.date) && good(r.day)) : undefined, p0 = pick[0]?.day;
  if (eve && p0 && p0.date > eve.day.date) return { d: eve.day.date, t: eve.day.tier, best: { d: p0.date, t: p0.tier, after: true } };
  const [a, b] = (eve && p0 && !pick.some((r) => good(r.day) && r.day.date < eve.day.date) /* 除夕以前就有好日子的，先说它，和点进去「1月最好」同一天（盲审 s28） */ ? [pick[0], eve] : pick.length ? pick : ok).slice(0, 2).map((r) => r.day).sort((x, y) => x.date.localeCompare(y.date));
  if (!a) return undefined;
  const work = !!b && !!o.office && !o.office(a.date) && o.office(b.date);
  return { d: a.date, t: a.tier, ...(b && rank(b) < rank(a) ? { best: { d: b.date, t: b.tier } } : work ? { best: { d: b.date, t: b.tier, work: true as const } } : {}) };
}
/** 近处有次吉、后面有更好的上吉。 */
function nearUp(t: Teaser, o: Pick<CardOpts, 'month' | 'today' | 'office'>): Near | undefined {
  const lead = t.lead ?? t.year?.lead, near = t.near ?? t.year?.near;
  return good(lead) && good(near) && near!.date < lead!.date && (o.month === o.today.slice(0, 7) || !t.near /* 那个月没有的，往后最近的那天 */ || near!.date.startsWith(o.month)) && (!o.office || (o.office(near!.date) && o.office(lead!.date))) ? { d: near!.date, t: near!.tier, best: { d: lead!.date, t: lead!.tier } } : undefined;
}
/** 白天的好钟点都和新人不太合的：退到几点直接说（r12j-2：「要退一步挑」没说挑哪段）。上面那张卡、下面那天的头一句同一句（N04f-3）。 */
export const nhSay = (at?: string): string => (at ? `好钟点都和新人不太合，非用这天的退一步挑${/5–7 点/.test(at) ? '清早' /* 和别处「5–7 点，清早」一个叫法 */ : /–[1-7] 点/.test(at) ? '天亮前' : ''} ${at}` : '白天的钟点都和新人不太合，要退一步挑');
/** 那天要留意的几句，接在「这是哪一天」后面。哪句说、谁先谁后只在这里定：只有几点能用只说一遍，领证不提接亲（29 批 N02g-3 等）；「三娘煞」「披麻」只在「为什么」里（14g-D）。x 是页面查好的那天的情况。 */
export function warnSay(d: TeaserDay, x: { ev: string; cert?: boolean; /** 钟点和新人不合的：介意的看哪天（rank.ts hourAltDay，和下面列表同一天） */ alt?: string; /** 选中那天另查到的「只有几点能用」（L06f-4），那行自己带了钟点的不用 */ only?: string; eve?: boolean; avoid?: string; work?: boolean; /** 要别人上班、来干活的：那天放什么假 */ off?: string; bed?: string; pals?: string; hit?: string; sj?: string; /** 新人的本命日（hunSay ownDaySay） */ own?: string; /** 看病：填了生日等级变好的，说为什么（10-B） */ up?: string }): string[] {
  const clock = !x.cert && x.ev !== 'kaoshi' && x.ev !== 'shangren' /* 几点开始由不得自己挑（盲审六 x55f-Z1） */;
  const late = clock && d.late ? bjLocal(d.late, d.date).replace(/\S时（(\d+–\d+ 点)，[^）]*）/g, '$1') : '';
  const eveOff = !!x.off && /除夕/.test(x.sj ?? '');
  return [
    x.off && `。${x.off}放假${eveOff ? '，又是除夕' : ''}，先问好人家上不上班。` /* 先说放假，自成一句（盲审六 x55f-D4：六个逗号连着） */,
    !late && !d.hour && !d.nh && clock && x.only && dayOnly(x.only),
    d.nh && clock && !late && `${nhSay(d.nhAt)}${x.alt ? `，介意的看${x.alt}` : ''}`,
    late && `${x.off ? '' : '但'}${dayOnly(onlyBest(late, d.hour, d.date)).replace(/^\d/, ' $&')}` /* 紧跟「最好的一天」：隔着「调休上班」的「但」接不上（N02g-3） */,
    x.up,
    x.ev === 'qiuyi' && /[06]/.test(String(new Date(`${d.date}T12:00:00Z`).getUTCDay())) && '周末先问医院开不开诊' /* 盲审七 y10f-3 */,
    x.eve && (/^(chuxing|jisi|qifu|saomu|jizao|yanke)$/.test(x.ev) ? '这天除夕' : '这天是除夕，多半都歇了，先问好对方'),
    x.avoid && `逢${x.avoid.slice(0, 3).replace('（', '')}，${x.ev === 'qiuyi' ? '看病打针不碍事' /* N22-8 */ : /^ti(tou|tai)$/.test(x.ev) ? '剃头是小事，照用' : '老说法大事避开'}`,
    x.work && '这天调休上班',
    x.bed && `冲${x.bed}`,
    x.pals && `冲${x.pals}，都要到场的看不冲的那天`,
    !x.bed && x.hit && `冲${x.hit}${x.ev === 'banjia' ? '，照用，当天留意即可' : ''}`,
    d.qm !== undefined ? `${qingSay(d.qm, d.date.slice(0, 4))}${d.qm ? '' : '，不讲究的照用'}` : !d.sn && x.sj && !eveOff && `逢${x.sj}${/鬼月|中元|寒衣|除夕/.test(x.sj) ? '，老辈人多避开，不讲究的照用' : /^[寅辰]日/.test(x.sj) ? `（老口诀说这天不宜${x.sj[0] === '寅' ? '祭拜' : '哭丧'}），急办的照用` : ''}`,
    x.own,
    d.ck && CHIKOU,
    d.wg?.length && (x.ev === 'chuxing' && d.wg.join() === '归忌' ? '回老家的另挑日子' /* 「逢归忌」没人懂（盲审七 y55m-8） */ : `逢${d.wg.join('、')}`),
    d.ts && (([, own, at]) => (own ? `胎神当天就在${at}，家有孕妇的避开` : `胎神这个月在${at}、当天不在，家有孕妇的留意`))(/正(在)(.)/.exec(d.ts) ?? ['', '', d.ts.includes('在灶') ? '灶' : '床']) /* 和候选列表同一句；原来叫人去点「为什么」（盲审二 s12m-6） */,
  ].filter((s): s is string => !!s);
}
/** 小字：这是哪一天、是不是周末、还有几天；warn 是要留意的（warnSay）。 */
export function rowSay(r: CardRow, o: CardOpts, warn: string[] = []): string {
  if (r.star) r = { ...r, tags: [r.star, ...r.tags.filter((x) => !/最好的一天$/.test(x))] }; // 「12月最好：」写在日子前面了
  const more = r.tags.slice(1), wk = good(r.day) && !o.office /* 入职、签约这类要上班日办的，周末不是好处 */ && o.weekend(r.day.date) && !o.sang?.(r.day.date) /* 家里忌日的周末不当好处说 */ && !warn.some((x) => x.startsWith('周末')) && !r.tags.some((x) => x.includes('周末'));
  const n = daysTo(r.day.date, o.today), yang = warn.some((x) => x.includes('杨公忌')); // 逢老说法要避开的，不叫「最好」（r05-30-1）
  return [`${yang ? r.tags[0].replace('最好的一天', '等级最高的一天') : warn.some((x) => /点能用/.test(x)) ? r.tags[0].replace('，照常走', '') /* 后面就说只有几点能用（32i-2） */ : r.tags[0]}${more.length ? `，也是${more.join('、')}` : ''}${wk ? `，${more.length ? '又' : '也'}是周末` : ''}`, ...(n ? [n === 1 ? '就是明天' : /能/.test(r.tags[0]) ? `离今天\u00a0${n} 天` /* 「能走的…还有 6 天」读成只剩 6 天（盲审五 w24m-11） */ : `还有\u00a0${n} 天` /* 不换行空格：WebKit 在这里断行会把「有」画两遍 */] : r.tags[0] === '就是今天' ? [] : ['就是今天']) /* 紧跟头一句，不拖在钟点后头（009-1；006-1「挑 13–15 点，还有 3 天」） */, ...warn.map((w) => o.must && /^但 5–21 点里只有 ([35]–\d+) 点、((?:19|21)–\d+) 点能用，\1 点最好$/.exec(w) ? w.replace(/^.*?([35]–\d+) 点、(\d+–\d+) 点能用.*$/, '好钟点只有 $1 点（最好）和 $2 点，嫌早的晚上走') /* 一句里五个钟点，读不过来（盲审七 y02f-10） */ : (o.must && /，[35]–\d+ 点最好$/.test(w) ? `${w}，${/(19|21)–\d+ 点能用/.test(w) ? '嫌太早的晚上走' : '赶不上的照车票走'}` /* 冬天六七点还没亮，不说「天亮再走」（r03h-5、r25h-8） */ : w)), ...(r.day.hour && !r.day.late /* 整段和最好的一段已经连着说了 */ && !(n === 0 && Number(/–(\d+)/.exec(r.day.hour)?.[1]) <= (o.h ?? 0)) ? [`挑 ${r.day.hour}${o.must && /^[35]–/.test(r.day.hour) ? `，赶不上的${r.day.hourTo ? `挑 ${r.day.hourTo.replace(/、/g, '或 ')}` : '照车票走'}` : ''}`] : [])].join('，').replace(/，(好钟点都和新人[^，]*，[^，]*)(，|$)/, (_x, a: string, b: string) => `。${a}${b && '。'}`) /* 一逗到底六件事，读不过来（盲审三 t24m-23） */.replace(/，(这天是清明)/, '。$1').replace(/(留意即可)，逢/, '$1。这天逢') /* 另一件事另起一句（盲审六 x34m-21、x05m-14） */.replace(/，。|。，/g, '。').replace(/。$/, '') + (r.note ? `。${r.note}` : '');
}
/** 他说了从哪天到哪天的，写明是哪几天：只查了七天，不说成整个月没有（盲审 s27）；半个月以上、跨月的给空 */
export const daysCut = (month: string, cut: CardOpts['cut']): string => { if (typeof cut !== 'object' || !cut.from.startsWith(month) || !cut.to.startsWith(month)) return ''; const a = Number(cut.from.slice(8)), b = Number(cut.to.slice(8)); return b - a < 16 ? `${Number(month.slice(5))}月${a}日${b > a ? `到${b}日` : ''}` : ''; };
/** 标题一句：先说这个月有没有。 */
export function cardTitle(t0: Pick<Teaser, 'top'> & Partial<Pick<Teaser, 'lead' | 'best' | 'office'>>, o: CardOpts, name: string, cert = false): string {
  // 上班日才办得成的事，好日子却都在放假的（r09e-2）：不说「有」
  const d0 = (t0.lead ?? t0.best)?.date, shut = !!t0.top && !!o.office && !!d0 && !o.office(d0) && !t0.office, t = shut ? { top: 0 } : t0, work = cert || shut;
  const now = o.month === o.today.slice(0, 7);
  const few = daysCut(o.month, o.cut), d1 = typeof o.cut === 'object' ? o.cut.from : '', d2 = typeof o.cut === 'object' ? o.cut.to : '';
  const when = `${o.cut ? '照你说的，' : ''}${few || (now ? '这个月' : `${o.month.slice(0, 4) === o.today.slice(0, 4) ? '' : `${o.month.slice(0, 4)}年`}${Number(o.month.slice(5))}月`)}${work ? '的工作日里' : ''}`;
  const mid = now && !few && o.today.slice(8) !== '01';
  // 月中打开只数今天以后的，说「往后」「还有」，免得和过去那几天的等级对不上
  if (o.since && o.month < o.since.slice(0, 7)) return `${o.sinceSay ?? '这个月刚剪过'}，先看后面的`;
  if (o.start?.startsWith(o.month)) return `${Number(o.start.slice(5, 7))}月${Number(o.start.slice(8))}日起，这个月${t.top ? '还有好日子' : `没有${name}的好日子`}`;
  if (t.top && o.since?.startsWith(o.month)) return `${Number(o.since.slice(5, 7))}月${Number(o.since.slice(8))}日起，这个月有 ${t.top} 天好日子`;
  const away = o.away?.startsWith(o.month);
  // 只问了一天、那天是「平」：直接答能办，不说「没有好日子」（盲审三 t06f-6）
  if (!t.top && few && d1 === d2 && t.best?.tier === '平' && !cert) return `${when}能${o.verb}，不算特别好`;
  if (t.top && few && d1 === d2 && !work) return `${when}就是好日子`; // 只问一天的，不写「8月16日有 1 天好日子」（盲审四 v17m-3）
  return t.top ? `${when}${mid || away ? '还' : ''}有 ${t.top} 天好日子` : away ? `${when}没有可换的好日子` : `${when}${mid ? '往后' : ''}没有${name}的好日子`;
}
