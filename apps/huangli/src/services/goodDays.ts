/**
 * 往后几天，几件事各有哪几天是吉日：「这一周」、过年安排、选日子的理发都从这里取（D-0042 第八节 3，N09-2），等级和常看、选日子同一个接口。
 * 白天没有能用时辰的、今天好钟点已经过了的、大年初一到初三不算，除夕写明是除夕（N03-5）；理发标出最近的一天和更好的一天（domain/nearBest.ts，和今日页同一处）。
 */
import { EVENT_LIST, nianOff, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { dayName } from '../domain/countdown';
import { AGAIN } from '../domain/after';
import { goneToday } from '../domain/decisive';
import { leftOf } from '../domain/drive';
import { atDesk, shown } from '../domain/errand';
import { lunarMd, mdOf, plus, weekOf } from '../domain/familyDays';
import { dayGz } from '../domain/ganzhi';
import { guonian } from '../domain/guonian';
import { LITTLE } from '../domain/homeSay';
import { weekday } from '../domain/forMe';
import { isEve, nearBest, yearEnd } from '../domain/nearBest';
import { dayOnly } from '../domain/rank';
import { fetchHour, fetchOften, fetchTeaser, fetchZiliao, type OftenItem } from './api';
import { holidayDefault } from './holidayRegion';
import { isSecret } from '../domain/secret';
import { hitsZhi, noLittle, sangOn } from './digest';
import { healing, openDates, sangReady } from './homeLine';
import { loadStore } from './jia';
import { daysTo } from './picked';
import { pickDefaults } from './pickArgs';
import { openRounds } from './rounds';

/** note：那天要一起说的，只有几点能用、逢归忌往亡（和选日子同一句）。top：最近、更好的那天。 */
export interface GoodDay { date: string; tier: string; note: string; top?: true; /** 那天是忌日、做七：「外婆的忌日」，note 里也写着 */ sang?: string; /** 挑几点「11–13 点」，过年安排才取 */ clock?: string }
/** 列出来给人看的那一小句：「钟点好挑」「更好的，只有 15–19 点能用」说的是哪天、该怎么办，听不出来。 */
export const noteSay = (note: string): string => note.replace('最近、钟点好挑的', '白天有好钟点' /* 不说「都行」：下午可能是凶时 */).replace(/更好的，只有 ?([\d–、至 ]+点)能用/, '这天更好，挑 $1').replace('更好的', '这天更好').replace(/只有 [\d–、 点]+能用/, dayOnly);
/** 接口一次最多 8 天，几段同时取；取不到就抛。 */
export async function goodDays(from: string, n: number, items: OftenItem[], ready: Promise<void> = sangReady(nowClock().day)): Promise<Partial<Record<EventId, GoodDay[]>>> {
  const now = nowClock();
  const [, ...parts] = await Promise.all([ready, ...Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(plus(from, i * 8), Math.min(8, n - i * 8), items))]);
  const days = parts.flatMap((p) => p.days);
  return Object.fromEntries(items.map(({ e }, i) => {
    const hit = e === 'titou' ? '' /* 理发另有 noLittle */ : hitsZhi(e, now.day);
    const all = days.map(({ date, tiers }) => ({ d: date, ...tiers[i], none: tiers[i].none || (!!hit && dayGz(date)[1] === hit) || (yearEnd(e, date) && !isEve(date)) || (date === now.day && (now.h >= 20 /* 选日子也是晚上 8 点起不算今天 */ || goneToday(e, tiers[i], now.h))) }));
    const hair = e === 'titou', good = all.filter((d) => /吉/.test(d.tier) && !d.none); // 除夕当天也列，写明店关得早：理发页写「今天上吉」，这里又说年前没有，是两个答案（r02f-1）
    const x = hair ? nearBest(all.filter((d) => !isEve(d.d) && !noLittle(now.day, d.d, e))) : null;
    return [e, good.map((d): GoodDay => {
      const mark = d.d === x?.best?.d ? '更好的' : d.d !== x?.d ? '' : !x.best ? '' : good.some((v) => v.d < d.d && v.only) ? '最近、钟点好挑的' /* 前头列着一天更近、只有清早能用的（34i-7） */ : '最近的';
      const sang = sangOn(now.day, d.d);
      return { date: d.d, tier: d.tier, ...(mark ? { top: true } : {}), ...(sang ? { sang } : {}), note: [mark, sang, hair && healing(d.d) && '先养着', isEve(d.d) && (hair && nianOff() /* 不放春节假的地方，那天是平常日子（N34g-5、N36h-5） */ ? '除夕，店多半早关' : '除夕'), d.d === now.day && d.only ? ((v) => (v && leftOf(d.only!, 0) !== v ? `今天还剩 ${v}` : d.only))(leftOf(d.only, now.h)) /* 过了的钟点不再推，和过年安排一句（盲审四 v28m-8） */ : d.only, d.wg && (e === 'chuxing' && d.wg === '归忌' ? '回老家的另挑日子' /* 同月历那张卡（盲审七 y55m-8） */ : `逢${d.wg}`)].filter(Boolean).join('，') };
    })];
  }));
}
const itemOf = (e: EventId): OftenItem => { const s = loadStore(), { couple, zhu } = pickDefaults(e, s.sets[s.cur] ?? {}, nowClock().day); return { e, couple, zhu }; };
/** 那天挑几点，「11–13 点」；不挑钟点的、取不到的给空。 */
export const clockAt = async (e: EventId, date: string) => /^(?!避开).*?(\d+–\d+ 点)/.exec(await fetchHour(date, itemOf(e)).catch(() => ''))?.[1] ?? '';
/** 同上，那天只有几点能用的照那几点说：理发页写「只有 15–19 点能用」，提醒里不另说 15–17 点（N37g-3）。 */
const clockOf = (e: EventId, { date }: GoodDay) => clockAt(e, date); // 只说一个钟点的，处处说最好的那段，和首句、提醒同一个（N09f-5）
const weekendOff = async () => { const { publishedHoliday } = await import('../domain/holidayTables'); return (d: string) => /[六日]/.test(weekOf(d)) && !publishedHoliday(d, holidayDefault() || 'cn')?.work; };
/** 头一个合适的日子；near 天内有周末也合适的，先给周末（r02-O），调休上班的不算周末。 */
async function firstCut(from: string, n: number, near = 7): Promise<(GoodDay & { early?: string; rush?: string; skip?: string }) | undefined> {
  const today = nowClock().day, raw = (await goodDays(from, n, [itemOf('titou')])).titou ?? [], all = raw.filter((v) => !noLittle(today, v.date, 'titou')), day = all.filter((v) => !isEve(v.date)), xs = day.length ? day : all; // 除夕店关得早，有别的就不推它（N09-新5）
  const off = await weekendOff();
  const x = xs.find((v) => v.date <= plus(xs[0].date, near) && off(v.date)) ?? xs[0];
  const { eve } = guonian(from), rush = x && off(x.date) && x.date < eve && eve <= plus(from, n) && !xs.some((v) => v.date > x.date && v.date < eve && off(v.date)) ? { rush: '过年前，合适的周末只剩这一天，早点约' } : {};
  const ji = x && raw.find((v) => v.sang && v.date < x.date), skip = ji ? { skip: `${mdOf(ji.date)}是${ji.sang}，避开了` } : {}; // 前头本来有一天合适，是忌日、做七，说一声为什么没推它（N37g-1）
  return x && x.date > xs[0].date ? { ...x, ...rush, ...skip, early: xs[0].date } : x && { ...x, ...rush, ...skip }; // 早几天也有合适的，一起说（r01-30-2）
}
/** 理发推到正月里的，都带这一句（r02-N、N03-22、N16-9）：「正月初九，家里讲究的等出正月，3月9日（周二）」；不在正月给空。理发页、下回那句、「该理发了」同一处。 */
export async function zhengSay(date: string, x0?: GoodDay): Promise<string> {
  const { m, d } = lunarMd(date);
  if (m !== 1) return '';
  const x = x0 ?? await afterZheng(date);
  return `正月${d <= 10 ? '初' : d < 20 ? '十' : d === 20 ? '二' : d < 30 ? '廿' : '三'}${'十一二三四五六七八九'[d % 10]}，家里讲究的等出正月${x ? `，可以改${mdOf(x.date)}（${weekOf(x.date)}）` : ''}`;
}
/** avoid：忌日由问的人自己给，不等「家里的日子」那份——那份正是它在算，等着就两头卡死，首页一直转圈。从 from 起 n 天里头一个合适理发的日子：除夕店关得早，除夕当天和 noLittle 的不算。没有给 undefined，取不到就抛。 */
export const firstHair = async (from: string, n: number, avoid?: string[]): Promise<string | undefined> => (await goodDays(from, n, [itemOf('titou')], avoid && Promise.resolve())).titou?.find((v) => !v.sang && !avoid?.includes(v.date) && !isEve(v.date) && !noLittle(nowClock().day, v.date, 'titou'))?.date;
/** 首页「理发改天」后面跟的那天：「周日可以」「明天可以，周六也行」；半个月里没有、取不到给空（r02-Q）。最近那天和常看、「往后几天」同一处取（N11f-1）、日子写法也同一个（N11g-9、N13g-6）；最近的是「平」，照实说能理，再给更好的那天（N17g-7）；七天内有周末也合适的，后面带上。只有清早能用的写明几点，再给一个白天的（N11g-12：说「明天可以」，到了明天首句却不提，因为九点就过了）。 */
export async function hairNext(today: string): Promise<string> {
  const s = loadStore(), from = plus(today, 1), say = (d: string) => (d < plus(today, 8) ? weekday(d, today) : mdOf(d));
  const [near, cut, xs] = await Promise.all([import('./ahead').then((m) => m.aheadDay(today, 'titou', s.sets[s.cur] ?? {}, from)).catch(() => null), firstCut(from, 14).catch(() => undefined), goodDays(from, 14, [itemOf('titou')]).then((r) => r.titou ?? [], (): GoodDay[] => [])]);
  const am = (v?: GoodDay) => /只有 ?([5-9]–[79] 点)能用/.exec(v?.note ?? '')?.[1];
  // 最近的、更好的不是同一天，两天都说：下面常看那格、「这一周」写的是最近的那天（r26i-4：这里说周五，下面写 14日周四）
  const [w, up] = ['最近的', '更好的'].map((k) => xs.find((x) => x.note.startsWith(k)));
  if (w && up) return `${say(w.date)}${am(w) ? ` ${am(w)}` : ''}可以，${say(up.date)}更好`;
  const at = near && near.d < plus(today, 15) ? near : undefined;
  if (at && !/吉/.test(at.t)) { const up = at.best?.d ?? cut?.date; return `${say(at.d)}能理${up ? `，${say(up)}更好` : ''}`; }
  const d = [at?.d, xs.find((v) => !v.sang && !isEve(v.date) && !noLittle(today, v.date, 'titou'))?.date /* 预告跨了月只给最好的那天，近一天的次吉漏了，和「往后几天」对不上（N34i-2） */].filter(Boolean).sort()[0] ?? cut?.date;
  if (!d) return '';
  const early = am(xs.find((v) => v.date === d));
  const more = early ? xs.find((v) => v.date > d && !am(v) && !noLittle(today, v.date))?.date : cut && cut.date > d && cut.date < plus(today, 7) ? cut.date : '';
  const eve = xs.find((v) => v.date < d && isEve(v.date) && !noLittle(today, v.date, 'titou'));
  if (eve) return `${say(eve.date)}除夕可以${nianOff() ? '，店多半早关' : ''}，${say(d)}也行`; // 除夕也是好日子，不叫人白等到年后（32i-3）
  return `${say(d)}${early ? ` ${early}` : ''}可以${more ? `，${say(more)}也行` : ''}`;
}
/** 落在正月的，出了正月头一个合适的；不在正月、取不到给 undefined。 */
async function afterZheng(date: string): Promise<GoodDay | undefined> {
  if (lunarMd(date).m !== 1) return undefined;
  let out = date;
  while (lunarMd(out).m === 1) out = plus(out, 1);
  return firstCut(out, 24, 14 /* 都等到出正月了，再等到周末也不迟（N16h-4：3月11日周四，21日周日也是上吉） */).catch(() => undefined);
}
/** 那几天里头一个下班后能去的平日：吉日，17–21 点里有一段是吉时、又不冲主事的人。前五个吉日都没有就不给。 */
async function eveCut(days: string[]): Promise<{ date: string; say: string } | undefined> {
  if (!days.length) return undefined;
  const { hoursFor } = await import('./hours'), s = loadStore(), jia = s.sets[s.cur] ?? {};
  const xs = ((await goodDays(days[0], daysTo(days[days.length - 1], days[0]) + 1, [itemOf('titou')])).titou ?? []).filter((v) => days.includes(v.date));
  for (const v of xs.slice(0, 5)) {
    const only = [...v.note.matchAll(/(\d+)–(\d+) 点/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const h = hoursFor((await fetchZiliao(v.date, 'low')).hours ?? [], jia).hours.filter((x) => /[酉戌]/.test(x.zhi) && /吉/.test(x.verdict) && (!only.length || only.some(([p, q]) => p <= (x.zhi === '酉' ? 17 : 19) && q >= (x.zhi === '酉' ? 19 : 21)))).pop(); // 两段都行的取晚的，下了班来得及
    if (h) return { date: v.date, say: `${mdOf(v.date)}（${weekOf(v.date)}） ${h.zhi === '酉' ? '17–19' : '19–21'} 点` };
  }
  return undefined;
}
/**
 * 往后半年每月一个（N16h、N16i-1）：先给周末里等级最好的一天，离上一条满三周，除夕、忌日、有正事的不算；没有合适周末的给一个下班后能去的平日，
 * 只剩正月里的照给，都写明（why）。那个月已经定了的用定的那天。真一天都没有的不在里面。
 * after：上一条是哪天。
 */
export async function cutMonths(after: string, n = 6): Promise<{ date: string; say: string; why?: string }[]> {
  const today = nowClock().day, off = await weekendOff(), { couple, zhu } = itemOf('titou'), out: { date: string; say: string; why?: string }[] = [];
  let last = after;
  for (let i = 1; i <= n; i++) {
    const m = new Date(Date.UTC(Number(after.slice(0, 4)), Number(after.slice(5, 7)) - 1 + i, 1)).toISOString().slice(0, 7), mon = `${Number(m.slice(5))}月`;
    const set = openDates(today).find((x) => x.event === 'titou' && x.date.startsWith(m));
    if (set) { last = set.date; continue; }
    const days = Array.from({ length: 31 }, (_, d) => plus(`${m}-01`, d)).filter((d) => d.startsWith(m) && d >= plus(last, 21));
    const can = days.filter((d) => !isEve(d) && !noLittle(today, d, 'titou')), zheng = (d: string) => lunarMd(d).m === 1;
    const wkend = async (ok: string[]) => {
      if (!ok.length) return undefined;
      const t = await fetchTeaser(m, 'titou', days[0], couple, zhu, false, undefined, 'month', undefined, undefined, days.filter((d) => !ok.includes(d)));
      // 一样好的取早的：取了月底那天，下个月隔不满三周就空了
      const x = (t.lead?.tier === t.best?.tier ? [t.lead, t.best] : [t.best, t.lead]).find((d) => d && ok.includes(d.date) && /吉/.test(d.tier));
      return x && { date: x.date, say: `${mdOf(x.date)}（${weekOf(x.date)}）${x.hour ? ` ${x.hour}` : ''}` };
    };
    const first = await wkend(can.filter((d) => off(d) && !zheng(d)));
    const late = first ? undefined : await eveCut(can.filter((d) => !off(d) && !zheng(d)));
    const yue = first || late ? undefined : (await wkend(can.filter((d) => off(d) && zheng(d)))) ?? await eveCut(can.filter((d) => !off(d) && zheng(d)));
    const ban = (d: string) => /[六日]/.test(weekOf(d)) && !off(d); // 周末调休上班（N16i-3）
    const x = first ?? (late ? { ...late, why: `${mon}没有合适的周末，给的${ban(late.date) ? '那天调休上班，下班后去' : '是下班后能去的平日'}` } : yue && { ...yue, why: `${mon}那天还在正月，家里讲究的跳过${ban(yue.date) ? '；那天调休上班，下班后去' : ''}` });
    if (!x) continue;
    last = x.date;
    out.push(x);
  }
  return out;
}
/** say：「1月23日（周六）11–13 点」；zheng：落在正月的那一句；later：等出正月的那天，也能放一条（r02-T）。 */
export interface Cut extends GoodDay { say: string; zheng: string; /** 只有晚上那一段的，说一声先问店里（r02-T、N16-16） */ dark?: string; early?: string; /** 周末调休要上班的，说一声（N16i-3） */ work?: string; /** 年前合适的周末只剩这一个（N16） */ rush?: string; /** 「1月23日是外婆的忌日，避开了」 */ skip?: string; later?: { date: string; say: string } }
/** 剪完满三周起该剪的那天：「该理发了」提醒、定日卡和办完那张卡上问的那句都用它（r02-J、N16-1）。四十多天里都没有给 undefined；取不到就抛。 */
export async function nextCut(cut: string, from = plus(cut, 21)): Promise<Cut | undefined> {
  const x = await firstCut([from, plus(cut, 21)].sort()[1], 24);
  if (!x) return undefined;
  const out = await afterZheng(x.date), sayOf = async (g: GoodDay) => { const h = await clockOf('titou', g); return `${mdOf(g.date)}（${weekOf(g.date)}）${h && ` ${h}`}`; };
  const [say, zheng, late, off] = await Promise.all([sayOf(x), zhengSay(x.date, out), out && sayOf(out), weekendOff()]);
  return { ...x, say, zheng, ...(/[六日]/.test(weekOf(x.date)) && !off(x.date) ? { work: `那天调休上班${/ (17|19)–/.test(say) ? '，下班去' : ''}` } : {}), ...(say.includes('、') ? {} /* 不止一段的，早晚都行 */ : / (19|21)–/.test(say) ? { dark: '只有晚上这段好，先问店里几点关门' } : / (5–7|5–9|7–9) 点/.test(say) ? { dark: '只有早上这段好，先问店里几点开门' } : {}), ...(out && late ? { later: { date: out.date, say: late } } : {}) };
}
/** 办完了下回哪天合适：隔够天数（domain/after.ts AGAIN）以后头一个吉日，那以后二十天里有周末也合适的给周末（3月4日周四、3月21日周日，上班的人要后一天）（N23 要什么、N23h-7）；收账这类上班办的不挑周末。两个月里没有给 undefined，取不到就抛。 */
export async function nextAgain(e: EventId, date: string): Promise<{ date: string; say: string; /** 只有晚上那段好的：说清楚；白天能去的另给一天（39j-2：冬天周日晚上 7 点去岸边） */ dark?: string; alt?: { date: string; say: string }; /** 中间空了两个多星期的，说清那一段没有（p04i-1：收账一下跳到七周后） */ skip?: string } | undefined> {
  const from = [plus(date, AGAIN[e] ?? 14), nowClock().day /* 那天过了还没去的，从今天往后找 */].sort()[1];
  const xs = ((await goodDays(from, 64, [itemOf(e)]))[e] ?? []).filter((v) => !v.sang && !isEve(v.date)), off = await weekendOff();
  if (!xs[0]) return undefined;
  // 约饭晚上正好；钓鱼、种花、去庙里这些先给白天有好钟点的周末，都在晚上的照给，另给一个白天的
  const desk = atDesk('', e), day = !desk && e !== 'yanke', ws = desk ? [] : xs.filter((v) => v.date <= plus(xs[0].date, 20) && off(v.date)), clocks = new Map<string, string>();
  const isDark = async (v: GoodDay) => { const h = await clockAt(e, v.date); clocks.set(v.date, h); return day && Number(/^(\d+)/.exec(h)?.[1] ?? 9) >= 17; };
  const first = async (vs: GoodDay[]) => { for (const v of vs) if (!await isDark(v)) return v; return undefined; };
  const sayOf = (v: GoodDay) => `${mdOf(v.date)}（${weekOf(v.date)}）${clocks.get(v.date) && ` ${clocks.get(v.date)}`}`;
  const x = await first(ws) ?? ws[0] ?? xs[0], late = await isDark(x), alt = late ? await first(xs.filter((v) => v !== x && off(v.date))) ?? await first(xs.filter((v) => !off(v.date)).slice(0, 12)) : undefined;
  return { date: x.date, say: sayOf(x), ...(late ? { dark: '那天好钟点只在晚上' } : {}), ...(alt ? { alt: { date: alt.date, say: sayOf(alt) } } : {}), ...(xs[0].date > plus(from, 14) ? { skip: `${mdOf(from)}到${mdOf(plus(xs[0].date, -1))}没有合适的日子，等不及的照常办` } : {}) };
}
/** 下回哪天：和办完那张卡上写的同一天。首页「接下来」留一行，前一晚那条也提一句（services/remind.ts）。hid：求子这类不写名字，提醒里也不说。 */
export interface Round { event: EventId; name: string; /** 自己起的叫法 */ own?: string; date: string; say: string; hid: boolean; hash: string }
export async function nextRounds(today: string): Promise<Round[]> {
  const xs = await Promise.all(openRounds(today).map(async ({ event, name, date }): Promise<Round[]> => {
    const x = event === 'titou' ? await nextCut(date, today) : event === 'chuxing' ? await import('./nextTrip').then((m) => m.nextTrips(today)).then(([v]) => v && { date: v.date, say: `${mdOf(v.date)}（${weekOf(v.date)}）${v.h && ` ${v.h}`}` }) : await nextAgain(event, date);
    const own = name !== dayName(event, showLabel(EVENT_LIST.find((v) => v.id === event)!.label)); // 自己起了名字的，点开还叫那个名字
    return x ? [{ event, name: event === 'chuxing' ? '出门' : shown(name), ...(own && event !== 'chuxing' ? { own: name } : {}), date: x.date, say: x.say, hid: isSecret(name, event), hash: `#/pick?e=${event}&m=${x.date.slice(0, 7)}&d=${x.date}${own && event !== 'chuxing' ? `&n=${encodeURIComponent(name)}` : ''}` }] : [];
  }));
  return xs.flat().sort((a, b) => a.date.localeCompare(b.date));
}
/** 加到日历那条的备注（N16 上次的建议）：「宜理发。要改日子的话，1月23日（周六）11–13 点也可以」（自己办的婚礼、搬家说「去不了」不通，r12l-5）。这天不是好日子的，只写后半句；往后十五天里没有的不写。 */
export async function calNote(e: EventId, name: string, date: string): Promise<string> {
  if (e === 'jiaqu' && !itemOf(e).couple) return '';
  const xs = (await goodDays(date, 16, [itemOf(e)]).catch(() => ({} as Awaited<ReturnType<typeof goodDays>>)))[e] ?? [];
  const alt = xs.find((x) => x.date > date && !(LITTLE.has(e) && noLittle(nowClock().day, x.date, e))), h = alt ? await clockOf(e, alt) : '';
  return [xs[0]?.date === date && `宜${name}`, alt && `要改日子的话，${mdOf(alt.date)}（${weekOf(alt.date)}）${h && ` ${h}`}也可以`].filter(Boolean).join('。');
}
/** 只列得下 n 天的：最近、更好的一定在，其余近的在前。 */
export const topDays = (xs: GoodDay[], n: number) => [...xs.filter((x) => x.top), ...xs.filter((x) => !x.top)].slice(0, n).sort((a, b) => a.date.localeCompare(b.date));
