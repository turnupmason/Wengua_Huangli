// 今日页「接着看」推哪天：和点进去「选日子」那张卡同一份预告，不另算（D-0042 r14-2：只领证的只推上班日，推的那天没过之前不变）
import { nowClock, sujiDay, type EventId } from '../domain/almanacShared';
import { gap, occurrences, plus } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { Near } from '../domain/nearBest';
import { ZANG_EV } from '../domain/calendarShare';
import { cardBase, cardRows, cutBefore, nearBetter, type CardOpts } from '../domain/pickCard';
import { fetchOften, fetchTeaser, fetchWhy, type OftenItem, type Teaser } from './api';
import { springSkip, yearEnd } from '../domain/nearBest';
import { readFamily } from './family';
import { holidayDefault } from './holidayRegion';
import { LITTLE } from '../domain/homeSay';
import { hitsZhi, noLittle } from './digest';
import { openDates, sangReady } from './homeLine';
import { expecting, familyGz, jiaDue, jiaNames, PARTNER_EV, partnersHit, type Jia } from './jia';
import { orderOf } from './order';
import { addWork, workDays, workText } from './reno';
import { pickDefaults, readLocal, saidOf, WORK_FIRST } from './pickArgs';

/** 日子是别人定的：只请人记下来，不推哪天（D-0042 L01-6）。 */
export const WHICH_DAY: Partial<Record<EventId, string>> = { kaoshi: '哪天考？记下来', qiuyi: '哪天去看病？记下来' };
/** 接着看的是领证还是办婚礼。 */
export const certAhead = (e: EventId) => e === 'jiaqu' && readLocal<boolean>('huangli.lingzheng') === true;

/** 婚床：婚礼定了的，安床只看婚礼前一个月里的，冲新人属相的那几天先让开（N04-2～5）。wed 是婚礼哪天。 */
export interface BedSpan { wed: string; from: string; to: string; /** 冲新人的、冲婚礼那天的（《剋择讲义》：新床大忌冲嫁日，日课单也这样让开，第七轮 y03m-5）：哪天冲谁 */ hit: Record<string, string> }
export function bedSpan(jia: Jia, today: string): BedSpan | undefined {
  const wed = openDates(today).find((x) => x.event === 'jiaqu' && x.name !== '领证' && x.date > today)?.date;
  if (!wed) return;
  const { bride, groom } = pickDefaults('jiaqu', jia, today).couple ?? {};
  const days = Array.from({ length: 30 }, (_, i) => plus(wed, i - 30)).filter((d) => d >= today);
  if (days[0] > plus(today, 330)) return; // 预告最远问到这天
  return { wed, from: days[0], to: plus(wed, -1), hit: Object.fromEntries(days.flatMap((d) => { const z = CHONG(dayGz(d)[1]); const who = [z === bride && '新娘', z === groom && '新郎', z === dayGz(wed)[1] && '婚礼那天'].filter(Boolean).join('、'); return who ? [[d, who]] : []; })) };
}

export { moveFrom, setWorkDays, WORK, workDays, workText } from './reno';
/** 已经定了大事的那几天（面试、签约；理发这类小事不算）、记了「别的」日子的（店里满房），不荐出远门。 */
export const busyDays = (today: string): string[] => [...openDates(today).filter((x) => x.event && x.event !== 'chuxing' && !LITTLE.has(x.event)).map((x) => x.date), ...readFamily().filter((x) => x.kind === 'other').map((x) => occurrences(x, today)[0].date)];
/** 不当「最好」「最近」推的几天（天数照数，等级不动），首页、选日子同一份：除夕到初三让开（过年办的、丧事除外），婚床躲开冲新人的，装修躲开放假天（邻居在家）和冲家里人的（N24-5）。off：那天放不放假。 */
export const skipDays = (e: EventId, from: string, jia: Jia, today: string, off: (d: string) => boolean, bed?: BedSpan): string[] | undefined => {
  if (bed) return Object.keys(bed.hit);
  // 快生的那三周到出月子，不推人装床、搬家（r40-新1：预产期 1 月 25 日，推 1 月 23 日装婴儿床）；自己要看那天，等级照旧
  const due = (e === 'anchuang' || e === 'banjia') && jia.pregnant ? jiaDue(jia, today) : undefined;
  if (due) return Array.from({ length: 62 }, (_, i) => plus(due, i - 21)).filter((d) => d >= from);
  if (e !== 'zhuangxiu') {
    const ding = e === 'jiaqu' ? openDates(today).find((x) => x.event === 'dinghun')?.date : undefined; // 定了订婚的，婚礼从订婚以后推（N25f-5）
    const spring = ZANG_EV.has(e) /* 丧事等不得 */ ? undefined : springSkip(e, from, 400) /* 选日子从这个月 1 日数起：十二月里只数 62 天，数不到二月的过年，推了正月初三（N23f-2） */;
    // 考试、手术、婚礼那天（和考前一天）不推去理发、约饭：首页小格、「往后几天」、理发页同一天（31d-1、r06-32-2）
    const big = LITTLE.has(e) ? [...openDates(today).flatMap((x) => [plus(x.date, -1), x.date]), ...Array.from({ length: 62 }, (_, i) => plus(from, i))].filter((d, i, all) => d >= from && all.indexOf(d) === i && noLittle(today, d, e)) : [];
    const hit = LITTLE.has(e) ? '' : hitsZhi(e, today); // 签约、出远门：冲「你」的那天，首页写着「大事另挑」（N24f-2）
    const hits = [...(hit ? [hit] : []), ...(e === 'chuxing' && !jia.single && pickDefaults(e, jia, today).unpicked ? familyGz(jia, today).filter(([n]) => jiaNames(jia).includes(n)).map(([, gz]) => CHONG(gz[1])) : [])]; // 没说谁去的，出远门多半两个人走，冲另一半的也往后放（盲审六 x52f-Z5）
    if (hits.length) big.push(...Array.from({ length: 400 }, (_, i) => plus(from, i)).filter((d) => hits.includes(dayGz(d)[1])));
    if (e === 'chuxing') big.unshift(...busyDays(today).filter((d) => d >= from)); // 那天已经定了面试、签约，不荐出远门（32j-4）
    if (ding && ding >= from) big.push(...Array.from({ length: 58 }, (_, i) => plus(from, i)).filter((d) => d <= ding));
    return big.length ? [...new Set([...(spring ?? []), ...big])] : spring;
  }
  const zhis = new Set(familyGz(jia, today).map(([, gz]) => gz[1]));
  return Array.from({ length: 62 }, (_, i) => plus(from, i)).filter((d) => off(d) || zhis.has(CHONG(dayGz(d)[1])));
};
/** 开业、签约、动工冲到合伙人的那几天（只是少推，等级不动，r20-30-3）：问预告时和上面那几天一起交上去。 */
export const withPals = (skip: string[] | undefined, e: EventId, from: string, jia: Jia, place?: string): string[] | undefined => {
  if (!PARTNER_EV.has(e)) return skip;
  const hit = Array.from({ length: 400 }, (_, i) => plus(from, i)).filter((d) => { const gz = dayGz(d); return partnersHit(jia, e, place, `?${CHONG(gz[1])}`, gz).length > 0; });
  return hit.length ? [...new Set([...(skip ?? []), ...hit])].slice(0, 62) : skip;
};
/** 往后最早的好日子，后面有更好的一起给（nearSay 写成「最近 …，更好的 …」）；一年里都没有的、等不了几个月的事，给最近能办的「平」。要对方上班的事不推放假那天。from：从哪天起找（宝宝满月）。 */
/** 好日子在半个月以后的面试、科目考试：让他挑的多半就这一两周，给这两周里头一个「平」的上班日（r22f-3：HR 问下周哪天，它答 3月18日）；没有给空。 */
export async function soonFlat(today: string, e: EventId, jia: Jia): Promise<string> {
  const { couple, zhu } = pickDefaults(e, jia, today), { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const days = (await Promise.all([1, 8].map((n) => fetchOften(plus(today, n), 7, [{ e, couple, zhu }])))).flatMap((x) => x.days);
  return days.find((d) => d.tiers[0]?.tier === '平' && !d.tiers[0].none /* 白天没有好时辰的，点进去又劝人另挑（盲审二 s24m-3） */ && isOfficeDay(d.date, publishedHoliday(d.date, holidayDefault() || 'cn')))?.date ?? '';
}
/** 那天上不上班，按设的假日地区。 */
export async function workDay(d: string): Promise<boolean> { const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables'); return isOfficeDay(d, publishedHoliday(d, holidayDefault() || 'cn')); }
/** 往后最近的一个好日子，周末也算（科目考试周末也能约，盲审六 x55f-Z3）；没有给空。 */
export async function soonGood(today: string, e: EventId, jia: Jia): Promise<string> {
  const { couple, zhu } = pickDefaults(e, jia, today), from = plus(today, 1);
  const near = (await fetchTeaser(from.slice(0, 7), e, from, couple, zhu, false, undefined, 'year', undefined, undefined, springSkip(e, today, 62))).year?.near;
  return near && /吉/.test(near.tier) ? near.date : '';
}
const RANK = ['上吉', '次吉', '平'];
/** 荐的头一天逢杨公忌、四离四绝的，往后一个星期里有一样好、不逢的就带上（月底那几天，下个月的不在预告里）；没有的照旧。ok：另有不能推的。 */
export async function dodged(t: Teaser, o: CardOpts, item: OftenItem, ok: (d: string) => boolean = () => true): Promise<Teaser> {
  const a = o.avoid && cardRows(t, o)[0]?.day;
  if (!a || !o.avoid!(a.date) || !RANK.includes(a.tier)) return t;
  const days = (await fetchOften(plus(a.date, 1), 7, [item]).catch(() => null))?.days ?? [];
  const xs = days.filter(({ date, tiers: [d] }) => d && RANK.includes(d.tier) && RANK.indexOf(d.tier) <= RANK.indexOf(a.tier) && (!d.none || (o.must && d.tier === '平')) && !o.avoid!(date) && !o.skip?.includes(date) && !yearEnd('', date) && (!o.office || o.office(date) || !o.office(a.date)) && ok(date)), x = xs[0]; // 白天没有好钟点的「平」也算，先给近的（D-0047 第 197、228 条）
  return x ? { ...t, dodge: { date: x.date, tier: x.tiers[0].tier, ...(x.tiers[0].only ? { late: x.tiers[0].only } : {}) } } : t;
}
/**
 * 「最近」「换到」：点的那天 d 前后两边都看，给出的 out 和 d 之间不许还有一样好（word 写「最近」「更好」的，是任何一个好日子）、这家人也能用的（盲审四 v25f-1：点 25 日叫人换到 2 日，26 日就是次吉）。
 * 一样远的给后面那天；没有更近的给空。ok：另有的条件（几号以前、上不上班、杨公忌）。免费、会员同一份。
 */
export async function closer(d: string, out: { date: string; tier: string }, item: OftenItem, any: boolean, from: string, today: string, jia: Jia, place: string | undefined, off: (d: string) => boolean, ok: (d: string) => boolean): Promise<{ date: string; tier: string } | null> {
  const far = Math.abs(gap(out.date, d)), max = any && out.tier !== '平' ? 1 : RANK.indexOf(out.tier), low = [from, plus(d, -32)].sort()[1];
  const skip = new Set(withPals(skipDays(item.e, low, jia, today, off), item.e, low, jia, place));
  for (let k = 0; k < 4 && k * 8 < far; k++) {
    const back = [plus(d, -8 * k - 8), low].sort()[1], n = gap(plus(d, -8 * k), back);
    const days = (await Promise.all([n > 0 ? fetchOften(back, n, [item]) : null, fetchOften(plus(d, 8 * k + 1), 8, [item])])).flatMap((x) => x?.days ?? []);
    const xs = days.map((x) => ({ date: x.date, tier: x.tiers[0].tier, none: x.tiers[0].none, n: Math.abs(gap(x.date, d)) })).filter((x) => RANK.includes(x.tier) && RANK.indexOf(x.tier) <= max && (!x.none || (item.e === 'chuxing' && x.tier === '平')) && (x.n < far || (x.n === far && x.date > out.date)) && !skip.has(x.date) && ok(x.date)).sort((a, b) => a.n - b.n || b.date.localeCompare(a.date));
    for (const x of xs) if (!sujiDay((await fetchWhy(x.date, item))?.cautions)) return { date: x.date, tier: x.tier }; // 逢元宵、鬼月这类的让开，和卡上同一条
  }
  return null;
}
export async function aheadDay(today: string, e: EventId, jia: Jia, from0 = today, ask: typeof fetchTeaser = fetchTeaser, any = false): Promise<Near | null> {
  if (WHICH_DAY[e] && !any) return null;
  const { couple, zhu } = pickDefaults(e, jia, today);
  if (e === 'jiaqu' && !couple) return null;
  if (LITTLE.has(e)) await sangReady(today);
  const bed = e === 'anchuang' ? bedSpan(jia, today) : undefined, clock = nowClock(), far = e === 'chuxing' && from0 > plus(today, 2) ? from0 : '' /* 看以后某一天的：接口只收从今天算起的，早的当跳过（32k-1） */, from = far ? today : bed?.from ?? (from0 === today && clock.day === today && clock.h >= 20 ? plus(today, 1) : from0) /* 晚上 8 点起不算今天，和选日子同一条 */;
  // 有先后的一串事：开业定了的，装修推在开业以前（34j-1，和选日子页同一处）
  const { lo, hi } = orderOf(e, certAhead(e) ? '领证' : saidOf(e), '', today), to = bed?.to ?? hi?.to, start = lo && lo.from > from && (!to || lo.from <= to) ? lo.from : far;
  if (to && to < from) return null;
  const work = WORK_FIRST.has(e) || e === 'kaoshi'; // 能自己约的面试、科目考试都在上班日（r30b-1：推了个周日）
  const place = holidayDefault() || 'x', month = (start || from).slice(0, 7);
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(e); // 同选日子页
  const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const hol = (d: string) => publishedHoliday(d, holidayDefault() || 'cn');
  const skip0 = withPals(skipDays(e, far || from, jia, today, (d) => !!hol(d) && !hol(d)!.work, bed), e, from, jia);
  const skip = start ? [...Array.from({ length: Number(start.slice(8)) - 1 }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`), ...(skip0 ?? [])].slice(0, 62) : skip0;
  const get = (scope: 'now' | 'year') => ask(month, e, from, couple, zhu, preg, preg ? jiaDue(jia) : undefined, scope, certAhead(e) ? place : undefined, work ? place : undefined, skip, to).then((t) => (start ? cutBefore(t, start) : t));
  let t: Teaser = await get('now');
  const office = work ? (d: string) => isOfficeDay(d, hol(d)) : undefined, weekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0 && !hol(d)?.work;
  const o: CardOpts = { month, today, weekend, ...cardBase(e, from), ...(skip ? { skip } : {}), ...(office ? { office } : {}), ...(e === 'kaoshi' ? { onlyWork: true } : {}) /* 周日没人面试（r30c-1、r22c-2） */ }, d0 = (t.lead ?? t.best)?.date;
  // 这个月没有的、有好日子却不是上班日（周末）的，再问往后一年，和选日子页同一个条件
  if (!t.top || (office && d0 && !office(d0) && !t.office) || (o.guest && d0 && !weekend(d0) && !t.weekend)) t = { ...t, year: (await get('year')).year };
  const near = nearBetter(await dodged(t, o, { e, couple, zhu }, (d) => !to || d <= to), o) ?? null, over = t.year?.over, last = near?.best?.d ?? near?.d;
  // 中间有更早的好日子、因老讲究让开的，首页也说一声，和选日子那张卡一样（盲审三 t24m-3）
  return near && over && last && over.date < last && over.date !== near.d && /吉/.test(over.tier) ? { ...near, over: { d: over.date, t: over.tier } } : near;
}
export interface ShopPlan { /** 还没定的那几步各排哪天 */ days: { e: 'qiyue' | 'zhuangxiu'; date: string; tier: string }[]; /** 排不出、赶不上的，直说 */ late?: string }
/** 照开业那天倒着排（p34j）：装修按工期往回推，签约在装修前头的上班日；每样挑等级最好的，一样好的挑晚的。已经定了的那步不动。 */
export async function shopPlan(open: string, had: { sign?: string; fit?: string }, jia: Jia, today: string): Promise<ShopPlan> {
  const { isOfficeDay, publishedHoliday } = await import('../domain/holidayTables');
  const hol = (d: string) => publishedHoliday(d, holidayDefault() || 'cn'), say = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
  const n = workDays(), first = plus(had.sign && had.sign > today ? had.sign : today, 1);
  let last = plus(had.fit ?? open, -1); // 最晚哪天
  const easy = Array.from({ length: Math.max(0, gap(last, first) + 1) }, (_, i) => plus(last, -i)).find((d) => addWork(d, n) <= open); // 这天开工还来得及
  if (!had.fit && easy && easy > plus(first, had.sign ? 0 : 1)) last = easy;
  const items = (['qiyue', 'zhuangxiu'] as const).map((e) => ({ e, zhu: pickDefaults(e, jia, today).zhu }));
  const got: Awaited<ReturnType<typeof fetchOften>>['days'] = [], shy = new Set<string>();
  /** 从 a 到 b 每天两样各是什么等级。 */
  const ask2 = async (a: string, b: string) => {
    got.push(...(await Promise.all(Array.from({ length: Math.ceil((gap(b, a) + 1) / 8) }, (_, i) => fetchOften(plus(a, i * 8), Math.min(8, gap(b, a) + 1 - i * 8), items)))).flatMap((x) => x.days));
    for (const d of skipDays('zhuangxiu', a, jia, today, (x) => !!hol(x) && !hol(x)!.work) ?? []) shy.add(d);
  };
  const RANK = ['上吉', '次吉', '平'];
  const best = (i: 0 | 1, before: string, ok: (d: string) => boolean) => got.filter((d) => d.date < before && RANK.includes(d.tiers[i]!.tier) && !d.tiers[i]!.none && ok(d.date)).sort((a, b) => RANK.indexOf(a.tiers[i]!.tier) - RANK.indexOf(b.tiers[i]!.tier) || b.date.localeCompare(a.date))[0];
  const sign = (before: string) => best(0, before, (d) => isOfficeDay(d, hol(d)));
  const room = (d: string) => !!had.sign || !!sign(d); // 前头还签得了约
  const pick = () => { const fit = had.fit ? undefined : best(1, plus(last, 1), (d) => !shy.has(d) && room(d)) ?? best(1, plus(last, 1), room); return { fit, deal: had.sign ? undefined : sign(had.fit ?? fit?.date ?? '') }; };
  // 赶得上完工的那一段凑不齐的：先往前找，再往后找（装不装得完底下另说），不叫人白改开业那天（盲审五 w07m-1）
  let fit: typeof got[number] | undefined, deal: typeof fit;
  const lack = () => (!had.fit && !fit) || (!had.sign && !deal);
  for (let to = last; lack() && to >= first; to = plus(to, -24)) { await ask2([first, plus(to, -23)].sort()[1]!, to); ({ fit, deal } = pick()); }
  for (let a = plus(last, 1); lack() && !had.fit && a < open; a = plus(a, 24)) { last = [plus(open, -1), plus(a, 23)].sort()[0]!; await ask2(a, last); ({ fit, deal } = pick()); }
  const days = [...(deal ? [{ e: 'qiyue' as const, date: deal.date, tier: deal.tiers[0]!.tier }] : []), ...(fit ? [{ e: 'zhuangxiu' as const, date: fit.date, tier: fit.tiers[1]!.tier }] : [])];
  const start = had.fit ?? fit?.date, end = start && addWork(start, n);
  return { days, ...((!had.fit && !fit) || (!had.sign && !deal) ? { late: `${say(open)}开业，那以前排不出${had.fit ? '签约' : had.sign ? '装修' : '签约和装修'}的日子，要改开业那天。` } : end && end > open ? { late: `装修按${workText(n)}算赶不上：${say(start)}开工，要到${say(end)}才弄完${gap(end, start) > n ? '（过年停工的日子不算）' : ''}。跟工长说好 ${gap(open, start)} 天能不能装完，装不完就改开业那天。` } : {}) };
}
