/**
 * 首页「倒数」那一行（T-首页版面.md 第 3 块）：定好的日子、家里的日子、应景的日子、「昨天搬家，顺利吗？」都从这里给，不另加卡片。
 * 这里不碰历法库：农历那些由 homePlan.ts 按需算好，存在本机，下次打开首帧就有。
 */
import { useEffect, useState } from 'react';
import { ASK_DAYS, asks, askSay, CAR, chainOf, doneWord, giftOf, HEAL, isOp, memoDone, memoOf, SCHOOL, scoreOf, VAX, type Answer } from '../domain/after';
import { chosenZone, eventWhere, nianLocal, nowClock, ymd, type EventId } from '../domain/almanacShared';
import { farZone, placeName } from '../domain/placeClock';
import { birthLine } from '../domain/callHome';
import { leftSay } from '../domain/countdown';
import { errandOf, overAt } from '../domain/errand';
import { dayOf, mdOf, sameSang } from '../domain/familyDays';
import { crowdSay, shopsSay, HOMING, LITTLE, type Step } from '../domain/homeSay';
import { nextSpring, yearEnd } from '../domain/nearBest';
import { hushed, hushLeft, isSecret, setHushed, YUN, YUN_KID } from '../domain/secret';
import { DRIVE_EVT, driveDay, readDrive } from './drive';
import { FAMILY_EVT, readFamily } from './family';
import { giftBack, giftsOn } from './gifts';
import { jiaDue, kidMarks, loadStore, overdue } from './jia';
import { hasNativeBridge } from './platform';
import { afterFirstView, eager, inTurn } from './startup';
import { anyKept } from './stays';
import { addPicked, calHour, inCal, clearOldCal, comingDates, dayGap, daysTo, dianOf, markCal, namePicked, oldCal, readKept, readPicked, type Coming, keepDates, openDates, type KeptDate } from './picked';
import { ZUOQI_LABELS } from '../domain/zuoqiLabels';
import { AFTER, read, dayKey, answerOf } from './answers';
import { monthly, monthlyBefore } from './lastEvent';
import { NEXT_ASK, readAsk } from './answers';
export { readAsk } from './answers';
export { openDates } from './picked';
export { dayKey, answerOf } from './answers';

export const AFTER_EVT = 'huangli:after';
/** 要准备的事打了勾的：键「叫法|日期」，值是那几条的原文。 */
const PREP = 'huangli.prep.v1';
const SOON = 'huangli.soon.v1';
/** 键里带日期的：打的勾过了一年清掉，不越存越多；办完怎么答的一直留着（D-0042：办过的事长期列在「我的」）。 */
function put<T>(key: string, k: string, v: T): boolean {
  const old = key === AFTER ? '' : new Date(Date.now() - 366 * 864e5).toISOString().slice(0, 10);
  try { localStorage.setItem(key, JSON.stringify({ ...Object.fromEntries(Object.entries(read<T>(key)).filter(([x]) => x.slice(-10) >= old)), [k]: v })); } catch { return false; }
  window.dispatchEvent(new Event(AFTER_EVT));
  return true;
}
export const setAnswer = (x: { name: string; date: string }, a: Answer) => put(AFTER, dayKey(x), a);
export const clearAnswer = (x: { name: string; date: string }) => put(AFTER, dayKey(x), undefined);
/** 「不用再提了」：和这一胎有关、还没到的定好的日子（产检、待产；没有别的小娃的，满月酒、百日宴也算）。 */
export const yunDates = (today: string, due: string): Coming[] => {
  const kids = (loadStore().sets[loadStore().cur]?.kids ?? []).filter((k) => k.birth !== due), baby = kids.some((k) => k.birth > shift(today, -366));
  return openDates(today).filter((x) => !x.sang && !x.guest && (YUN.test(x.name) || (!baby && /满月|百日|胎头/.test(x.name)) || (!kids.length && YUN_KID.test(x.name))));
};
/** 停下来：倒数、提醒、小组件都从 openDates 取，记成「改期了」就都不提；记的那条留着，每月都记的改成只这一回。 */
export const stopYun = (xs: Coming[]): void => xs.forEach((x) => {
  if (x.every) for (const [g, l] of Object.entries(readKept())) if (l.some((k) => k.every && k.name === x.name)) keepDates(g, l.map((k) => (k.every && k.name === x.name ? { ...k, every: undefined, date: x.date } : k)));
  setAnswer(x, 'moved');
});
/** 每月都记的：这一回点了「交了」的换成下一回；last 刚过去、或刚点过的那回是哪天，paid 点过没有（盲审三 t26m-2）。 */
export interface MonthRow extends Coming { last?: string; paid?: boolean }
export const monthRows = (today: string): MonthRow[] => comingDates(today).filter((x) => x.every).map((x) => {
  const first = x.key.slice(-10);
  if (answerOf(x)) return { ...x, date: monthly(first, shift(x.date, 1)), last: x.date, paid: true };
  const last = monthlyBefore(first, today), a = last ? answerOf({ name: x.name, date: last }) : undefined;
  return last && a !== 'moved' /* 记的时候就过了的，不问 */ ? { ...x, last, paid: !!a } : x;
});
/** 每月的、头一回写在以前的：刚记下，不问上一回交了没有。 */
export const skipLast = (name: string, date: string, today: string) => { const last = monthlyBefore(date, today); if (last && !answerOf({ name, date: last })) setAnswer({ name, date: last }, 'moved'); };
/** 改了名字，答过的跟着搬过去。 */
export const moveAnswers = (from: string, to: string) => { for (const [k, a] of Object.entries(read<Answer>(AFTER))) if (k.slice(0, -11) === from) { put(AFTER, k, undefined); put(AFTER, to + k.slice(-11), a); } };
/** 自己记的只这一回的，过了那天还没说办没办（盲审三 t26m-3）。出成绩、开学这类另有下文，不问。 */
const unsaid = (x: Coming, today: string): boolean => !!x.mine && !x.every && x.date < today && !answerOf(x) && (!memoOf(x) || !!memoDone(x.name)) && !giftOf(x.name, x.sang) && !chainOf(x.name) /* 酒席、搬家这类首页自己会问 */;
const UNSAID_DAYS = 30;
/** 一个月以内的先问；再久的收进「办过的事」，写「过了的」。 */
export const unsaidDates = (today: string): Coming[] => comingDates('').filter((x) => unsaid(x, today) && daysTo(today, x.date) <= UNSAID_DAYS).reverse();
/** 存着的原样：两个人的单子，后面跟着「\t谁、哪天」（写法见 domain/tickLink.ts）。跟账号同步的、搬到新日子的照这份。 */
export const rawTicks = (x: { name: string; date: string }): string[] => { const v = read<string[]>(PREP)[dayKey(x)]; return Array.isArray(v) ? v : []; };
const plainTick = (t: string) => t.split('\t')[0];
export const ticked = (x: { name: string; date: string }): string[] => rawTicks(x).map(plainTick);
export const setTicked = (x: { name: string; date: string }, xs: string[]) => put(PREP, dayKey(x), xs);
/** 两个人的单子上勾过又取消的，写法和上面一样（r12l-1）：发给对方时带着，没勾过的不算。 */
export const rawOff = (x: { name: string; date: string }): string[] => (readAsk()[`取消|${dayKey(x)}`] ?? '').split('\n').filter(Boolean);
export const setOff = (x: { name: string; date: string }, xs: string[]) => { if (xs.length || rawOff(x).length) putAsk(`取消|${dayKey(x)}`, xs.join('\n')); };
/** 清掉以后从日历、对方的链接拿回一件的：首页那行「拿回来」再留 7 天，别的定过的也找得到（r12l-3）。拿回来以前调用。 */
export const MORE = '还有别的';
export const moreBack = () => { if (!hasNativeBridge() && !anyKept()) putAsk(MORE, nowClock().day); };
/** 从手机日历点回来再定的：勾过的几样日历带不了，这里不当「一样没办」说（r12k-4）；合回来了、说没勾过的收走。 */
const lostKey = (x: { name: string; date: string }) => `单子|${dayKey(x)}`;
export const ticksLost = (x: { name: string; date: string }): boolean => readAsk()[lostKey(x)] === 'x';
export const setTicksLost = (x: { name: string; date: string }, on: boolean) => { if (!on || !readAsk()[lostKey(x)]) putAsk(lostKey(x), on ? 'x' : 'no'); }; // 说过没勾过的不再问

/** 「就定这天」：加上这一天；原来答过「改期了」的又定回同一天，照样倒数。 */
/** 这回是从手机日历哪条点进来的（「事|日期」）：日历里已经有了，定下这天不再请他放一遍，也不再问过年（r02-X）。 */
export const calFrom = new Set<string>();
/** who：换的是叫什么的那件（同一天有两件时只动它）。 */
/** 刚把哪天换成哪天：定好的卡上能撤回（盲审七 y26f-5）。shortcut: 只记这一回，关掉 App 就没了。 */
let swapped: { event: EventId; from: string; to: string; name: string; now: string; cal: boolean; h?: string } | undefined;
export const swapBack = (e: EventId, d: string) => (swapped?.event === e && swapped.to === d ? swapped : undefined);
export function undoSwap(): boolean {
  const x = swapped;
  if (!x || !fixDay(x.event, x.from, x.name, [x.to], x.now)) return false;
  if (x.cal) markCal(x.event, x.from, x.h);
  swapped = undefined;
  return true;
}
export function fixDay(event: EventId, date: string, name?: string, out?: string[], who?: string): boolean {
  const old = out?.length === 1 && out[0] !== date ? comingDates('').find((x) => x.event === event && x.date === out[0] && (!who || x.name === who)) : undefined;
  // 两个孩子同一天开学：一天只记一条，名字并在一起，不然后定的那个没记上也说「定好了」（盲审四 v13m-4）
  const twin = event === 'ruxue' && !out?.length && name?.endsWith('入学') ? comingDates('').find((x) => x.event === event && x.date === date && x.name.endsWith('入学') && !x.name.includes(name.slice(0, -2))) : undefined;
  const before = comingDates('').filter((x) => x.event === event && x.date === date).map((x) => x.name);
  const cal = !!old && inCal(event, old.date), h = old && calHour(event, old.date);
  if (!addPicked(event, date, name, out, who)) return false;
  // 先放着的就是这天：定下就算有了答复。原来取消定日、点了「不办了」，它又冒出来问（盲审七 y01f-4）
  const held = read<{ n?: string }>(HOLD)[`${event}|${date}`];
  if (held && (held.n === '领证') === (name === '领证')) dropHold({ event, date });
  if (twin && twin.name.length > 2) renameDay({ event, name: twin.name, date }, `${twin.name.slice(0, -2)}、${name}`);
  const here = comingDates('').filter((x) => x.event === event && x.date === date), now = here.find((x) => !before.includes(x.name)) ?? here.find((x) => x.name === (name ?? who)) ?? here[0];
  swapped = old && now ? { event, from: old.date, to: date, name: old.name, now: now.name, cal, h } : undefined;
  if (old) carryTicks(old, now);
  if (calFrom.has(`${event}|${date}`)) markCal(event, date);
  if (now && answerOf(now) === 'moved') put(AFTER, dayKey(now), undefined);
  return true;
}
/** 跟人家约过日子的那几样：换了一天就要再对一遍（N04h-5）。 */
const isDated = (t: string) => /酒店|场地|司仪|摄影|请帖|亲友|亲戚|外地来的|接亲的|搬家公司|师傅|石匠|墓园|回程的票|票买好|住处|预约|约好人|约十分|先约好|哪天送|几号送|哪天能到|先送到|位子|请假|婚假|挂好号|碰头|告诉|说一声|工人哪天|几点到，两家|先和领导/.test(t);
/** 换了一天，勾过的跟着过来；跟人家约过日子的那几样去掉勾、记下是哪几样，单子上说一声（N04h-5：原来全没勾了，也没说）。 */
function carryTicks(old: Coming, now?: Coming): void {
  const had = rawTicks(old);
  if (!now || !had.length || ticked(now).length) return;
  const again = had.map(plainTick).filter(isDated);
  setTicked(now, had.filter((t) => !isDated(plainTick(t))));
  setOff(now, rawOff(old)); setOff(old, []);
  put(PREP, dayKey(old), undefined);
  if (again.length) putAsk(`换|${dayKey(now)}`, [old.date, ...again].join('|'));
}
/** 换过日子、还没重新对过的那几样：[原来哪天, 哪几样]。都勾回来就没有了。 */
export const redoTicks = (x: { name: string; date: string }, done = ticked(x)): [string, string[]] | undefined => { const [d, ...xs] = (readAsk()[`换|${dayKey(x)}`] ?? '').split('|'), left = xs.filter((t) => !done.includes(t)); return left.length ? [d, left] : undefined; };
/** 考试写上是哪一门（L01h-1）：名字只存一处，倒数、我的、这一周、日历、提醒、分享都照它念；照旧名字记着的——打的勾、问到哪了、记下的出成绩那天——一起搬过去。 */
export function renameDay(x: { event: EventId; name: string; date: string }, name: string): boolean {
  if (name === x.name) return true;
  if (!namePicked(x.event, x.date, name, x.name)) return false;
  const [from, to] = [dayKey(x), dayKey({ name, date: x.date })];
  for (const key of [AFTER, PREP, NEXT_ASK]) { const { [from]: v, ...rest } = read<unknown>(key); if (v !== undefined) try { localStorage.setItem(key, JSON.stringify({ ...rest, [to]: v })); } catch { /* 记不下：只是再问一回 */ } }
  if (hushed(x.name)) setHushed(name, true);
  const next = readKept().next ?? [], same = comingDates('').some((y) => y.event === x.event && y.name === x.name);
  if (!same && next.some((k) => k.name.startsWith(x.name) && RESULT.test(k.name))) keepDates('next', next.map((k) => (k.name.startsWith(x.name) && RESULT.test(k.name) ? { ...k, name: name + k.name.slice(x.name.length) } : k)));
  // 签约写上、改了是哪家店：记下的付款、交铺、合同到期跟着改（34j-3）
  const [a, b] = [dianOf(x.name), dianOf(name)], deal = new RegExp(`^${a.replace(/[^\p{L}\p{N}]/gu, '\\$&')}(付款|交[铺厂房接]|合同到期)$`, 'u');
  if (x.event === 'qiyue' && a !== b && !same && next.some((k) => deal.test(k.name))) keepDates('next', next.map((k) => (deal.test(k.name) && k.date >= x.date ? { ...k, name: b + k.name.slice(a.length) } : k)));
  window.dispatchEvent(new Event(AFTER_EVT));
  return true;
}
/** 理发、洗头、约饭这类：不用提前 7 天备，桌面和每天那条只在最后两天倒数（L03-N）。 */
export const isSmall = (x: { name: string; event?: EventId }) => !!x.event && LITTLE.has(x.event) && (x.event !== 'yanke' || (/^约|饭|聚/.test(x.name) && !/两家|双方|亲家|家长|宴|席|寿/.test(x.name) /* 要早早订桌的，改个名字不能少一次提醒（盲审七 y04m-5） */));
/** 看过没定的（30 天验收 r14-C：「先放着，到时问我」）：键「事|日期」，n 叫法，at 头一回哪天问，s 点「再放放」的那天。定了同一件、那天到了就不再问。 */
const HOLD = 'huangli.hold.v1';
export interface Held { event: EventId; date: string; name: string; hash: string; /** 正在问的是哪天起问的，没在问就是下回哪天问；不再问了的没有 */ at?: string; /** 这几天正问着 */ now: boolean; /** 今天和往后哪几天问 */ asks: string[]; /** 放着的时候是哪一等 */ t?: string }
/** 婚礼、搬家、装修、买房、开业要早早张罗：放两周问一回，往后每月一回（14g-A：婚礼前一周才问，酒店早订不上了）。领证是登记手续，照小事提前十天。 */
export const slowHold = (event: EventId, n: string) => /^(jiaqu|dinghun|banjia|zhuangxiu|maifang|kaiye)$/.test(event) && n !== '领证';
/** 哪几天问：头一回，大事往后每月一回，再是前十天、前三天；碰上除夕到初三的往后挪一星期。 */
function holdAsks(date: string, at: string, slow: boolean): string[] {
  const xs = [at];
  if (slow) for (let d = shift(at, 30); d < shift(date, -17); d = shift(d, 30)) xs.push(d);
  for (const n of [-10, -3]) if (shift(date, n) > shift(xs.at(-1)!, 3)) xs.push(shift(date, n));
  return xs.map((d) => (yearEnd('', d) ? shift(d, 7) : d));
}
/** 太近的不放，直接定。 */
export const holdOn = (date: string, today: string) => daysTo(date, today) > 2;
/** back：问的那天碰到长假的，挪到放假前最后一个上班日（remind.ts workDay，r14-H）；挪到今天以前的不挪。 */
export const holdDay = (event: EventId, date: string, n: string, today: string, back = (d: string) => d) => {
  const far = daysTo(date, today), soon = shift(today, slowHold(event, n) ? 14 : 3);
  const at = far <= 5 ? shift(date, -2) : far > 28 && /^(yanke|manyue|bairi)$/.test(event) ? shift(date, -28) /* 摆酒要订桌子（r23e-2） */ : slowHold(event, n) && far > 24 ? soon : [shift(date, -10), shift(today, 3)].sort()[1], b = back(at);
  return put(HOLD, `${event}|${date}`, { n, at: b > today ? b : at });
};
/** 「再放放」：这回不问了，下回照排好的问。给下回哪天。 */
export function holdLater(x: Pick<Held, 'event' | 'date'>, today: string): string | undefined {
  const k = `${x.event}|${x.date}`, v = read<object>(HOLD)[k];
  if (v) put(HOLD, k, { ...v, s: today });
  return heldDates(today).find((y) => y.event === x.event && y.date === x.date)?.at;
}
export const dropHold = (x: Pick<Held, 'event' | 'date'>) => put(HOLD, `${x.event}|${x.date}`, undefined);
/** 放着的时候是哪一等：后来改了「我家」、等级降了好说一声（盲审七 y01f-3）。 */
export const holdTier = ({ event, date }: Pick<Held, 'event' | 'date'>, t: string) => { const k = `${event}|${date}`, v = read<object>(HOLD)[k]; if (v) put(HOLD, k, { ...v, t }); };
export function heldDates(today: string): Held[] {
  const own = comingDates('').filter((x) => answerOf(x) !== 'moved');
  return Object.entries(read<{ n?: string; at?: string; s?: string; t?: string }>(HOLD)).flatMap(([k, v]): Held[] => {
    const [event, date] = k.split('|') as [EventId, string];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || date < today || typeof v?.n !== 'string' || typeof v.at !== 'string') return [];
    const cert = v.n === '领证';
    if (own.some((x) => x.event === event && (x.name === '领证') === cert && (x.date === date || (x.date >= today && !answerOf(x)) || (slowHold(event, v.n!) && x.date <= today && daysTo(today, x.date) <= 60) /* 家刚搬完，不再问放着的另一天搬不搬（盲审六 x06f-2）；理发、签约这类常办的照问 */))) return [];
    // 以前存的大事都是提前七天才问，照现在的每月一回：从那天往回数，三十天一格
    const slow = slowHold(event, v.n), old = slow && v.at === shift(date, -7) && daysTo(date, today) > 24;
    const all = holdAsks(date, old ? shift(date, -10 - 30 * Math.floor((daysTo(date, today) - 7) / 30)) : v.at, slow).filter((d) => d > (v.s ?? ''));
    // 问四天没理的先收起来，下回再问；最后那回一直问到那天
    const past = all.filter((d) => d <= today).pop(), now = !!past && (daysTo(today, past) < 4 || past === all.at(-1));
    return [{ event, date, name: v.n, hash: `#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}${event !== 'jiaqu' ? '' : cert ? '&lz=1' : '&lz=0'}`, at: now ? past : all.find((d) => d > today), now, asks: all.filter((d) => d >= today), ...(typeof v.t === 'string' ? { t: v.t } : {}) }];
  }).sort((a, b) => a.date.localeCompare(b.date));
}
/** 这件事自己的「今天」：办事地和这一页不同的，照它那边算（盲审五 w18m-4：人还没出门就问「昨天回国，路上顺利吗」）。 */
const itsDay = (event: string | undefined, today: string): string => shift(today, dayGap(event, today));
/** 办过的事，最近的在前；改期的、做七这些不是「办」的不算。how：点过顺不顺利的才有。 */
export interface DoneItem { key: string; name: string; date: string; sang: boolean; hash: string; event?: EventId; how?: string; /** 首页问过、一直没答的：没说办了没有 */ late?: true; drop: () => void }
export const doneDates = (today: string): DoneItem[] => comingDates('').flatMap((x): DoneItem[] => {
  const a = answerOf(x), old = unsaid(x, today);
  if (x.every || (x.date >= itsDay(x.event, today) && !a) || a === 'moved' || (old && daysTo(today, x.date) <= UNSAID_DAYS) || (memoOf(x) && !(x.mine && memoDone(x.name)) && !(/^(还款|尾款|首付)$|付款$/.test(x.name) && !x.every) /* 付过的款留个底（r27d-4） */) /* 只是记一下的（对方还钱、出成绩）不是他办的事（N32-14） */ || ZUOQI_LABELS.includes(x.name)) return [];
  return [{ key: x.key, name: x.name, date: x.date, sang: x.sang, hash: x.hash, event: x.event, drop: x.drop, ...(old ? { how: '过了的' } : {}), ...(!a && !x.sang && !old && x.date < today && asks(x.name, x.event) && !(x.event === 'chuxing' && readDrive().on) ? { late: true as const } : {}), ...(!x.sang && (a === 'ok' || a === 'bumpy') ? { how: errandOf(x.name, x.event).btn[a === 'ok' ? 0 : 1] /* 他点的那几个字：点「没什么鱼」不记成「有点小插曲」（39i-4） */ } : {}) }];
}).reverse();
/** 自家办的酒席、谁随了多少还一笔没记的；只写「请客」的多半是约朋友，不算。首页那行、人情账、第二天那条提醒都问它。 */
export const owesGift = (x: { name: string; date: string; sang?: boolean }): boolean => x.name !== '请客' && !!giftOf(x.name, x.sang) && !giftsOn(x.date);
/** 首页三天内留一行，人情账打开先选好它（N19g-1）。 */
export const giftDue = (today: string, n: number): DoneItem | undefined => doneDates(today).find((x) => owesGift(x) && x.date < today && daysTo(today, x.date) <= n);
/** 已经办完了（r16-1）：换成真办的那天，叫法照旧，记下不再倒数。日课单、做七定的没有 event，只记答案。存不了给 false。 */
export function markDone(x: { name: string; date: string; event?: EventId }, on: string, a: Answer = 'seen'): boolean {
  if (x.event && on !== x.date) {
    if (!addPicked(x.event, on, x.name, [x.date], x.name)) return false;
  }
  return setAnswer({ name: x.name, date: x.event ? on : x.date }, a);
}

/** 点错了、其实还没办：退回定着的那天，照旧倒数（盲审五 w02m-2）。 */
export function undoDone(x: { name: string; date: string; event?: EventId }, on: string): void {
  if (x.event && on !== x.date) addPicked(x.event, x.date, x.name, [on], x.name);
  clearAnswer({ name: x.name, date: x.event ? on : x.date });
}

/** 办完多少天以内不再推荐（30 天验收 r02-1、L03-4、r10-5：刚剪完两天又催，手术做完还「接着看看病」）。没列的多是一回的事，当 90 天。 */
const REST: Partial<Record<EventId, number>> = { titou: 21, muyu: 0, jisi: 0, qifu: 0, chuxing: 7, yanke: 7, qiyue: 30 /* 和搬家一起办的，别一个「办过了」一个又推（16-I） */, kaoshi: 30 };
/** 这件事办完多少天以内不推下一天。 */
export const quietDays = (e: EventId) => REST[e] ?? 90;
/** 隔一阵该再做的：过了几天算「又到时候了」。 */
const DUE: Partial<Record<EventId, number>> = { titou: 24 };
/**
 * 这件事现在到哪一步，今日页四格、「接着看」、提醒、「我的」都问它，不各算各的。
 * next：已经定了哪天（name 用户的叫法）；last：上回哪天办的；rest：刚办完，先不推荐；due：隔够了，可以说「上次 12月27日」。
 */
export function eventState(e: EventId, today: string, ok: (x: Coming) => boolean = () => true): { next?: string; last?: string; name?: string; rest: boolean; due: boolean; /** 看病、手术不到半个月，理发洗头先放着 */ nurse?: true } {
  const day = itsDay(e, today);
  const mine = comingDates('').filter((x) => x.event === e && ok(x));
  const next = mine.find((x) => x.date >= day && !answerOf(x));
  // 当天就点了「办完了」的也算办过
  const last = mine.filter((x) => (x.date < day ? answerOf(x) !== 'moved' : x.date === day && !!answerOf(x))).pop();
  const ago = last ? daysTo(today, last.date) : Infinity;
  const nurse = !next && (e === 'titou' || e === 'muyu') && healing(today) ? true as const : undefined;
  return { next: next?.date, last: last?.date, name: (next ?? last)?.name, rest: nurse || (!next && ago < (e === 'chuxing' && readDrive().on ? 0 /* 常跑车的天天要看（N12-8） */ : quietDays(e))), due: !nurse && !next && !!DUE[e] && ago >= DUE[e]! && ago <= 90, ...(nurse ? { nurse } : {}) };
}

/** 刚剪过的，哪天剪的（三周内不再推，L03-O）；没剪过、只是手术后先养着的，没有这一天（N22-1：拿空的当日子，理发页打不开）。 */
export const justCut = (today: string): string => { const s = eventState('titou', today); return (s.rest && !s.nurse && s.last) || ''; };
/** 定过理发、日子过了还没说剪没剪的：理发页先问一句，不当剪过了把日子收走（盲审 u01-H1）。 */
export const askCut = (today: string): string => { const d = justCut(today); return d && !answerOf({ name: eventState('titou', today).name!, date: d }) ? d : ''; };
/** 动过手术、拔牙、住院不到半个月：洗头、理发先不推荐（r10-A）；疫苗、体检、平常看病不算（N22-3）。给最近那回的叫法。 */
export function healing(d: string): string | undefined {
  const xs = comingDates('').filter((x) => x.event === 'qiuyi' && HEAL.test(x.name) && (x.date < d ? answerOf(x) !== 'moved' : x.date === d && !!answerOf(x)) && daysTo(d, x.date) < 15);
  return xs.pop()?.name;
}

const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 手术后的复查：from 那天以后定过的，点过「不用复查」的，不再问、不再响。 */
export const fuSet = (x: Coming, from: string) => readAsk()[`复查|${x.date}`] === 'x' || comingDates('').some((y) => y.event === 'qiuyi' && y.date > x.date && y.date >= from && answerOf(y) !== 'moved');
/** 手术过后满一周、一个月、三个月，复查还没定的是哪一件（10g-B）。on：从那条提醒点进来的，手术那天。 */
export const FU_LATER = '约复查';
export const fuAsk = (today: string, on = ''): Coming | undefined => !on && comingDates(today).some((x) => x.name === FU_LATER) /* 说了过几天再提的，先不催 */ ? undefined : comingDates('').filter((x) => isOp(x) && x.date < today && answerOf(x) !== 'moved' && (on ? x.date === on : daysTo(today, x.date) >= 7 && daysTo(today, x.date) <= 120)).reverse().find((x) => !fuSet(x, shift(x.date, [90, 30, 7].find((n) => daysTo(today, x.date) >= n) ?? 0)));
export const FU_GAP = 3;
/** 首页那一行：满一周、一个月、三个月那天和三天后各提一回，每回留三天；说了「过三天再说」的从那天算起。和手机提醒同一套（homePlan.ts afterNotes），「我的」里一直在。 */
export function fuDue(today: string): Coming | undefined {
  const x = fuAsk(today), wait = comingDates('').filter((v) => v.name === FU_LATER).pop()?.date;
  if (!x) return undefined;
  const from = [shift(x.date, [90, 30, 7].find((n) => daysTo(today, x.date) >= n) ?? 7), wait ?? ''].sort()[1];
  return daysTo(today, from) < FU_GAP * 2 ? x : undefined;
}
/** 「每天一句」加到日历放到哪天（只记在这台设备）：eve 前一晚响的，picks 是放的时候定好的那几件。提醒页写着，快放完首页提一句（N34g-1、L06g-3）。 */
export interface DailyCal { eve: boolean; to: string; picks: string[] }
const DAILY_CAL = 'huangli.dailycal.v1';
export const readDailyCal = (): DailyCal | undefined => { const x = read<unknown>(DAILY_CAL) as Partial<DailyCal>; return /^\d{4}-\d\d-\d\d$/.test(x.to ?? '') ? { eve: !!x.eve, to: x.to!, picks: Array.isArray(x.picks) ? x.picks : [] } : undefined; };
export const putDailyCal = (x: DailyCal) => { try { localStorage.setItem(DAILY_CAL, JSON.stringify(x)); } catch { /* 记不下，只是下回不写放到哪天 */ } };
/** 「每月一条」放到哪个月、放的时候已经定好的是哪几件（只记在这台设备）：后来又定下、记下的，那张卡上请他再放一次（r24j-2）。 */
export interface YueCal { z: string; who: string; to: string; picks: string[]; /** 放进去时推的哪几天：没存生日的再放一次，还是这几天（r24k-1） */ good?: string[] }
const YUE_CAL = 'huangli.yuecal.v1';
export const readYueCal = (): YueCal | undefined => { const x = read<unknown>(YUE_CAL) as Partial<YueCal>; return /^\d{4}-\d\d$/.test(x.to ?? '') && /^[子丑寅卯辰巳午未申酉戌亥]$/.test(x.z ?? '') ? { z: x.z!, who: String(x.who || '你'), to: x.to!, picks: Array.isArray(x.picks) ? x.picks.map(String) : [], ...(Array.isArray(x.good) ? { good: x.good.map(String) } : {}) } : undefined; };
export const putYueCal = (x: YueCal) => { try { localStorage.setItem(YUE_CAL, JSON.stringify(x)); } catch { /* 记不下，只是下回不提 */ } };
/** 这天定的事，日历里每月那条还没带上的：放过才说，1 号还没到、又在放到的那个月以内。 */
export const yueLacks = (date: string, today: string): YueCal | undefined => { const c = readYueCal(), m = date.slice(0, 7); return c && m > today.slice(0, 7) && m <= c.to && openDates(today).some((x) => x.date === date && !c.picks.includes(dayKey(x))) ? c : undefined; };
/** 今天以后还响几回；负数是说完了。 */
export const dailyLeft = (x: DailyCal, today: string) => daysTo(x.to, today) - (x.eve ? 1 : 0);
/** 点「昨天出远门，顺利吗？」那条提醒进来的，问的是哪天的事：隔多久点都照问（盲审五 w19m-2）；地址换掉以后还记得。 */
let askedOn = '';
/** 办完了还没答的（往前看 7 天），刚办完的在前；点过「已经办完了」、没说顺不顺利就走开的，从点的那天起接着问三天（16-G）。 */
export const askList = (today: string): Coming[] => (askedOn = /[?&]ask=1&on=(\d{4}-\d\d-\d\d)/.exec(globalThis.location?.hash ?? '')?.[1] ?? askedOn, comingDates('')).filter((x) => {
  const a = answerOf(x), tap = x.date === askedOn;
  const day = itsDay(x.event, today);
  return x.date <= day && asks(x.name, x.event) && (tap || !(x.event === 'chuxing' && readDrive().on)) /* 常跑车的，过了自己算办完（N12-3） */ && (a ? a.startsWith('done:') && daysTo(today, a.slice(5)) < 3 : (x.date < day || (isOver(x) && x.event !== 'chuxing' /* 人还在外头 */ && !x.sang)) && (tap || daysTo(today, x.date) <= ASK_DAYS));
}).reverse();
/** 就是今天的事，办得差不多的钟点过了（errand.ts overAt）：首页当晚就问一句（05h-1：最想说「成了」的就是当晚），不再叫他照定好的时间来。 */
export const isOver = (x: { name: string; date: string; event?: string; /** 首页挪过一天的，原来是哪天 */ on?: string }): boolean => ((n, d) => (d === n.day && n.h >= overAt(x.name, x.event)) || (d < n.day && !!dayGap(x.event, nowClock().day)) /* 单按国内时间定的，那边已经过了那天 */)(nowClock(undefined, x.event), x.on ?? x.date);
/** 单按国内时间定的，今天、明天照那边说：「国内明天搬家」。 */
const thereSay = (x: Coming, today: string): string | undefined => { const g = dayGap(x.event, today), n = daysTo(x.date, today) - g, z = x.event && eventWhere(x.event) ? farZone(x.event, x.date) : undefined; return n < 0 || (n > 1 ? !g : !z && !g) ? undefined : n > 1 ? leftSay(x.name, n, x.sang) /* 天数照那边的今天数，和点进去那张卡一样（盲审六 x18m-2） */ : `${z ? placeName(z) : '当地' /* 整页按北京、出门照人在的地方（盲审五 w18m-4） */}${leftSay(x.name, n, x.sang)}`; };
/** 顺手问的一句：头一回没理的，隔三天再问一次，一共两次（D-0047 第 126 条）；点了不用的不再问。id 存在 nextask 里：头一回哪天，第二回哪天前面加「2|」。 */
export const twice = (id: string, today: string): boolean => { const v = readAsk()[id]; return !v || (v !== 'x' && (v.startsWith('2|') ? v.slice(2) === today : v === today || daysTo(today, v) >= 3)); };
export const sawTwice = (id: string, today: string) => { const v = readAsk()[id]; if (!v) putAsk(id, today); else if (v !== 'x' && !v.startsWith('2|') && v !== today && daysTo(today, v) >= 3) putAsk(id, `2|${today}`); };
/** 一星期里接着考下一场的（连考两天、期末一考几门）：考完最后一场才问成绩，不一门一问；面试各家问各家的，只有同一家连着两天的才并。 */
const nextTo = (a: Coming, b: Coming) => a.event === b.event && a.event !== 'jiechu' /* 借钱一笔问一笔（32i-1） */ && ((n) => n > 0 && n <= (a.event === 'kaoshi' && !/面试|见工/.test(a.name + b.name) ? 7 : a.name === b.name ? 1 : 0))(daysTo(b.date, a.date));
export const moreAfter = (x: Pick<Coming, 'name' | 'date' | 'event'>): boolean => comingDates('').some((y) => nextTo(x as Coming, y));
/** 同一个考期里的几门（高数、英语、概率），早的在前；同一门连考两天的只算一门。只有一门的、面试，给空：照单独一场问。 */
export function examRun(name: string): Coming[] {
  const xs = comingDates('').filter((x) => x.event === 'kaoshi' && answerOf(x) !== 'moved'), i = xs.map((x) => x.name).lastIndexOf(name);
  if (i < 0) return [];
  let a = i, b = i;
  while (a > 0 && nextTo(xs[a - 1], xs[a])) a--;
  while (b < xs.length - 1 && nextTo(xs[b], xs[b + 1])) b++;
  const run = xs.slice(a, b + 1).filter((x, k, l) => !l.slice(k + 1).some((y) => y.name === x.name));
  return run.length > 1 ? run : [];
}
/** 这一门记下的出成绩那天；以前几门合着记的「考试出成绩」也算。 */
export const scoreDay = (x: { name: string; date: string }): KeptDate | undefined => (readKept().next ?? []).find((k) => (k.name === `${x.name}出成绩` || k.name === '考试出成绩') && k.date >= x.date);
/** 「高数考试出成绩」是哪个考期的：几门一起考的，给那几门。 */
export const runOfScore = (what: string): Coming[] => (/出成绩$/.test(what) ? examRun(what.replace(/出成绩$/, '')) : []);
export interface NextDay { /** 记下以后叫什么 */ what: string; ask: string; /** 能选「每月都记」的：发工资先勾上，付款先不勾（N01-25） */ every?: boolean; /** 开店签的约：what 前面带着哪家店（34j-3） */ shop?: string }
/** 「旺角店付款、交铺、合同到期」：店名只说一遍；own：这件事的名字，前面已经写着的不再说。 */
export const whatSay = (xs: NextDay[], own = ''): string => xs.map((x, i) => (x.shop && (i || own.startsWith(x.shop)) ? x.what.slice(x.shop.length) : x.what.replace(own, ''))).join('、');
/**
 * 办完以后还有哪几天要记：考完的成绩、入职的试用期和发工资、签完约的付款、交房、到期（N30-5）。记过的不再问，去掉了又能重记。定日卡、办完卡、首页、提醒、日历文件都从这里取。
 * 开店的带着店名记，几家店各记各的；shortcut: 不是店的同一时候签两份约，付款、交房只记得下一份。
 */
export function nextDays(name: string, event: EventId | undefined, today: string, /** 办的那天：借钱一笔一笔认 */ date?: string): NextDay[] {
  const r = /面试|见工|签/.test(name) && !/考/.test(name) ? '结果' : '成绩', c = chainOf(name, event), now = nowClock().day;
  const moved = comingDates('').some((x) => x.event === 'banjia' && (x.date < now ? answerOf(x) !== 'moved' : !!answerOf(x)) && daysTo(now, x.date) <= 60);
  const dian = event === 'qiyue' || event === 'maifang' ? dianOf(name) : '';
  const give = /车/.test(name) ? '交车' : /厂|仓/.test(name) ? '交厂' : dian || /铺|店/.test(name) ? '交铺' : /房/.test(name) ? '交房' : '交接';
  const xs: NextDay[] = VAX.test(name) ? [{ what: '打疫苗', ask: '下一针哪天' }]
    : event === 'kaoshi' ? ((run) => { const at = run.find((x) => x.name === name)?.date ?? ''; return run.length ? run.filter((x) => x.date <= at && !/^(ok|bumpy)$/.test(answerOf(x) ?? '') && !scoreDay(x)).map((x) => ({ what: `${x.name}出成绩`, ask: `${x.name}成绩哪天出` })) /* 一门一行（L01i） */ : /^(ok|bumpy)$/.test(date ? answerOf({ name, date }) ?? '' : '') ? [] : [{ what: `${name}出${r}`, ask: `${r}哪天出` }]; })(examRun(name))
    : name === '辞职' ? (openDates(today).some((x) => x.event === 'shangren') ? [] : [{ what: '入职', ask: '新工作哪天入职' }])
    : event === 'jiechu' ? [{ what: '对方还钱', ask: '说好哪天还' }]
    : event === 'shangren' ? [{ what: '试用期到期', ask: '试用期到哪天' }, { what: '发工资', ask: '哪天发工资', every: true }]
    : /过户/.test(name) && comingDates('').some((x) => CAR.test(x.name) && x.date <= today && daysTo(today, x.date) < 120) ? [] /* 车的过户，不问交房付款（r09c-2） */
    : c === 'deal' || c === 'house' || (event === 'qiyue' && c !== 'car') ? [{ what: '付款', ask: '哪天付款', every: false }, ...([{ what: give, ask: give === '交接' ? (/合同|合约/.test(name) ? '哪天交接' : '哪天交房、交车') : `哪天${give}` }]), ...(c === 'house' || /买|定金|过户/.test(name) ? [] : [{ what: '合同到期', ask: '合同到哪天' }])].filter((x) => !moved || /车|厂|仓|铺|店/.test(name) || dian || x.what === '合同到期') /* 都搬进去了，只剩合同到哪天（16g-E） */.map((x) => (dian ? { ...x, what: dian + x.what, shop: dian } : x))
    : [];
  if (event === 'jiechu' && date && name !== '辞职') return debtsOf(date).length ? [] : xs;
  const kept = (readKept().next ?? []).filter((k) => !k.back);
  // 说好还钱的那天过了，首页在问「还了没」，这里不再当没记过（N32-14）
  return xs.filter((x) => !kept.some((k) => k.name === x.what && (k.every || k.date >= today || (k.name !== DEBT && daysTo(today, k.date) <= 30) /* 刚过的那笔不当没记过（r27c-1） */ || (k.name === DEBT && daysTo(today, k.date) <= DEBT_DAYS))));
}
/** 说好哪天还的那一条；过了一星期内问还了没。 */
export const DEBT = '对方还钱', DEBT_DAYS = 7;
const debts = (): KeptDate[] => (readKept().next ?? []).filter((x) => x.name === DEBT).sort((a, b) => a.date.localeCompare(b.date));
/** 还没还的（N32-21）：说好的那天过了多久都列在「我的」，答了才收。 */
export const owing = (): KeptDate[] => debts().filter((x) => !x.back);
/** 还清的，刚还的在前。 */
export const paid = (): KeptDate[] => debts().filter((x) => x.back).sort((a, b) => b.back!.localeCompare(a.back!));
/** 以前记的没写是哪天借的：照先后对到还没对上的那几次借钱。 */
const lent = (): [string, KeptDate][] => { const xs = debts(), old = xs.filter((x) => !x.from), days = (readPicked().jiechu ?? []).filter((d) => !xs.some((x) => x.from === d)); return [...xs.flatMap((x): [string, KeptDate][] => (x.from ? [[x.from, x]] : [])), ...days.flatMap((d, i): [string, KeptDate][] => (old[i] ? [[d, old[i]]] : []))]; };
/** 那天借出去的是哪几笔。 */
export const debtsOf = (date: string): KeptDate[] => lent().filter(([d]) => d === date).map(([, x]) => x);
/** 这一笔是哪天借的；对不上的给空。 */
export const lentOn = (x: KeptDate): string => lent().find(([, y]) => sameDebt(x, y))?.[0] ?? '';
export const sameDebt = (a: Omit<KeptDate, 'name'>, b: Omit<KeptDate, 'name'>) => a.date === b.date && a.from === b.from && a.who === b.who && a.n === b.n && a.back === b.back;
/** 「阿强，3 万元」；都没填的是空的。 */
export const oweSay = (x: Pick<KeptDate, 'who' | 'n'>) => [x.who, x.n && (x.n >= 1e4 && x.n % 1000 === 0 ? `${x.n / 1e4} 万元` : `${x.n} 元`)].filter(Boolean).join('，');
/** back 是还清那天：这一笔挪到「还清的」；不给就是不用再问了，整笔去掉。那次借钱也不再问「说好哪天还」。 */
export function settle(x: KeptDate, back?: string): boolean {
  const on = lentOn(x), all = readKept().next ?? [], i = all.findIndex((k) => k.name === DEBT && sameDebt(k, x));
  if (i < 0 || !keepDates('next', all.flatMap((k, j) => (j !== i ? [k] : back ? [{ ...k, ...(on ? { from: on } : {}), back }] : [])))) return false;
  for (const y of comingDates('')) if (y.event === 'jiechu' && y.date === on) putAsk(dayKey(y), 'x');
  return true;
}
/** 「考试出成绩」「面试出结果」那一条。 */
export const RESULT = /出?(成绩|结果)$/;
export const putAsk = (id: string, v: string) => { try { localStorage.setItem(NEXT_ASK, JSON.stringify(Object.fromEntries([...Object.entries(readAsk()).filter(([k]) => k !== id), [id, v]].slice(-40)))); } catch { /* 记不下，下次再问一回 */ } window.dispatchEvent(new Event(AFTER_EVT)); };
/** 九宫格换月那行点过「换好了」的是哪天。 */
export const TURN = 'wojia';
/** 换过日子的，手机日历里还留着的旧那天。年后开工、辞职没有事项，记在这里：「旧|叫法|新的那天」（34h-1）。 */
export const oldDay = (x: { name: string; date: string; event?: EventId }): string | undefined => (x.event ? oldCal(x.event, x.date) : readAsk()[`旧|${x.name}|${x.date}`]) || undefined;
export const clearOld = (x: { name: string; date: string; event?: EventId }) => (x.event ? clearOldCal(x.event, x.date) : putAsk(`旧|${x.name}|${x.date}`, ''));
/** 考完、入职这类不问顺不顺利的，也要有下文（N07-C：考完那晚首页只剩「尾牙还有 2 天」）：当天晚上 6 点起问七天，记了、点了「不用」就收。连考两天的，考完最后一天才问。 */
export const nextUp = (x: Coming): boolean => (((x.event === 'kaoshi' || x.event === 'shangren' || x.event === 'jiechu') && !asks(x.name, x.event)) || (VAX.test(x.name) && answerOf(x) === 'seen') /* 接种本不在手边的，回头还能填下一针（N22f-6） */ || (x.name === '辞职' && answerOf(x) === 'ok' && daysTo(nowClock().day, x.date) >= 3) /* 答「顺利」那会儿多半还不知道哪天入职，过三天再问一回（r24i-5） */ || (x.event === 'qiyue' && answerOf(x) === 'ok') /* 签完答了「顺利」、付款还没记（r27-D4） */) && answerOf(x) !== 'moved' && !((a) => a === 'x' || (a?.startsWith('wait|') && a.slice(5) > nowClock().day))(readAsk()[dayKey(x)])
  && nextDays(x.name, x.event, x.date, x.date).length > 0 && !moreAfter(x);
/** 「考过了，成绩哪天出？」 */
/** 答过「还不知道」、还没到再问那天的（r06-32-1）。 */
export const waiting = (x: { name: string; date: string }, today: string) => ((w) => !!w?.startsWith('wait|') && w.slice(5) > today)(readAsk()[dayKey(x)]);
/** 出了成绩有过了、没过的（L01j-4）：面试看录没录，高考、中考看分数，期末考不问过没过（N22f-1）。 */
export const graded = (name: string): boolean => !SCHOOL.test(name) && !/高考|中考/.test(name) && (/考/.test(name) || !/面试|见工|签|结果/.test(name));
export const nextSay = (x: { name: string; date: string; event?: EventId }) => isScoreDue(x, nowClock().day) ? `${x.name}${/面试|见工/.test(x.name) ? '结果' : '成绩'}出了吗？` : isSecret(x.name, x.event) ? '你记下的事办过了，还有哪天要记？' /* 首页最上面那行不写是什么（N23-2） */ : `${doneWord(x.name, x.event)}，${((qs) => (x.event === 'kaoshi' && qs.length > 1 ? '各门成绩哪天出' : qs[0]?.ask))(nextDays(x.name, x.event, x.date))}？`;

/** 成绩、结果当天答过「出了」「还没出」的：首句、最上面那行跟着换，不再照没答过的说（32j-2）。 */
export const outOf = (x: { name: string; date: string }, today: string): '出了' | '还没出' | undefined => (!RESULT.test(x.name) || x.date !== today ? undefined : readAsk()[dayKey(x)] === 'x' ? '出了' : waiting(x, today) ? '还没出' : undefined);
/** 考完两个星期以上、哪天出一直没记的：不再问「成绩哪天出」，问出了没有（r06h）。清过资料、从日历点回来的也一样。 */
export const isScoreDue = (x: { name: string; date: string; event?: string }, today: string): boolean => x.event === 'kaoshi' && !SCHOOL.test(x.name) && daysTo(today, x.date) >= 14 && !waiting(x, today) && !moreAfter(x as Coming) && (examRun(x.name).length ? nextDays(x.name, 'kaoshi', today).length > 0 : !(readKept().next ?? []).some((k) => RESULT.test(k.name) && k.date >= x.date) && !/^(ok|bumpy)$/.test(answerOf(x as Coming) ?? '')) && readAsk()[dayKey(x)] !== 'x';
/** 面试、考公、考证没有「哪天回家、开学」这两样，接成绩和下一场。 */
export const NO_TERM = /面试|见工|考公|公务员|教资|证|驾|科目|雅思|托福|资格|职称/;
/** 考完放假回家的那场考试：到家以后接着问哪天开学。 */
export const termOf = (x: { name: string; date: string; event?: string }): Coming | undefined => (x.event === 'chuxing' && HOMING.test(x.name) ? comingDates('').find((y) => y.event === 'kaoshi' && y.date <= x.date && daysTo(x.date, y.date) <= 60 && !NO_TERM.test(y.name)) : undefined);
/** 到家那张问过「开学哪天」，没填、也没点「不用」的，留到第二天（06j-3）。头一回问是哪天，记在「开学|回家|那天」。 */
export const termKey = (x: { name: string; date: string }) => `开学|${dayKey(x)}`;
const termAsk = (today: string): Coming[] => (readAsk()['考完开学'] === 'x' || (readKept().next ?? []).some((k) => k.name === '开学' && k.date >= today) ? [] : comingDates('').filter((x) => ((d) => !!d && daysTo(today, d) <= 1)(readAsk()[termKey(x)]) && !!termOf(x)));
/** 点了「出了」那天（06j-2）：一个月里从日历再点进来，后面还有面试的那一行还在。 */
export const outKey = (x: { name: string; date: string }) => `出了|${dayKey(x)}`;
export const isOut = (x: { name: string; date: string }, today: string): boolean => ((d) => !!d && daysTo(today, d) <= 30)(readAsk()[outKey(x)]);
/** 问话那一行，首页倒数和选日子同一句。 */
export const askItem = (x: Coming, today: string): LineItem => ({ key: `ask|${x.key}`, name: isSecret(x.name, x.event) ? '那件事，办得怎么样？' /* 和提醒一样不写名字（N23g-1） */ : askSay(x.name, x.date === today ? '今天' : x.date === shift(today, -1) ? '昨天' : dayOf(x.date, today), x.sang, x.event), date: x.date, sang: x.sang, hash: x.hash, event: x.event, ask: 'after', of: x.name });
/** 填的是预产期、日子已经到了还没改的：满月、百日都照它算，要问一声。 */
export function bornAsk(today: string): { name: string; date: string } | undefined {
  const s = loadStore();
  const j = s.sets[s.cur] ?? {};
  const k = jiaDue(j, today) ? undefined : overdue(j, today);
  const x = k && { name: '宝宝出生', date: k.birth };
  return x && !answerOf(x) ? x : undefined;
}

/**
 * 倒数那一行里的一件。is：用「明天是……」的说法（冬至、奶奶的农历生日），不是的直接接（明天搬家）；ask：整句就是问话（name），点开答，of 是那件事的叫法；
 * note：点开看到的一句；event：选日子里定的，点了去那天。
 */
export interface LineItem { /** 替客户定的，只列一行 */ guest?: true; key: string; name: string; date: string; sang: boolean; hash: string; event?: EventId; is?: boolean; ask?: 'after' | 'born' | 'hold' | 'next' | 'pass' | 'debt'; of?: string; note?: string; /** 倒数里换这一句：周岁还有 10 天，3 天后请客 */ say?: string; /** 连着考几天的，say 里写全了哪几天 */ run?: true; /** 预产期：点开直接能说「已经生了」 */ due?: boolean; /** 手术、婚礼、考试 */ big?: true; /** 过节、应景的，不是他自己的事 */ fest?: true; /** 在国外过年那张单子，小字写这周哪件；点了直接过去 */ todo?: string; /** 装修那条线上的：点开给整条线 */ reno?: true }
/** homePlan.ts 算好的：show 从哪天起上这一行。 */
export interface Soon { /** 人在国外，这天给谁打生日电话；date 是国内那边的生日 */ call?: { who: string; date: string }; step?: Step; name: string; date: string; show: string; hash: string; sang?: boolean; is?: boolean; note?: string; due?: boolean; fest?: true; todo?: string; child?: true; reno?: true; /** 装修那步过了还没说办没办 */ ask?: 'after' }
/** 家里人的日子（生日、忌日、给家里打电话）照手机上的今天算，不跟着办事地走（盲审四 v19m-3）。 */
export const hereDay = (today: string): string => (today === nowClock().day ? ymd(new Date()) : today);
export const isHome = (x: { hash: string; event?: string; reno?: true }): boolean => !x.event && !x.reno && x.hash.startsWith('#/wode');
/** 这一条和「今天」差着一天的，家里人的日子照手机算、办事地选了别处。 */
export const homeFar = (x: { hash: string; event?: string; reno?: true }, today: string): boolean => isHome(x) && hereDay(today) !== today;
/** 家里的日子、我家一改就重算。 */
const soonKey = () => ['huangli.family.v1', 'huangli.jia.v2', 'huangli.picked.v1', 'huangli.ta.v1', 'huangli.follow.v1', 'huangli.abroad.v1'].map((k) => localStorage.getItem(k) ?? '').join('\n') + `\n${Intl.DateTimeFormat().resolvedOptions().timeZone}|${chosenZone('') ?? ''}` /* 换了时区、办事地就重算（盲审四 v19m-5：打电话那条丢了，改回来也不出来） */ + (nianLocal() ? '' : ((c) => (nextSpring(c.day, 1) === shift(c.day, 1) ? `\n${c.h}` : ''))(nowClock())) /* 人在国外的除夕：那行写的是国内这会儿，过一个钟头重算 */;
const soonSaved = (): { key: string; at: string; items: Soon[]; ji?: string[] } | null => { try { return JSON.parse(localStorage.getItem(SOON) ?? 'null'); } catch { return null; } };
/** 存好的往后 40 天家里的日子，不管到没到该说的那天：今日页首句用（services/digest.ts homeNow）。 */
export const soonSaid = (): Soon[] => { const s = soonSaved(), key = soonKey(), near = s?.key === key ? s.items : []; return far?.key.endsWith(`\n${key}`) ? [...near, ...far.items.filter((x) => !near.some((v) => v.name === x.name && v.date === x.date))] : near; };
/** 翻到存的那 40 天以外的某一天（从「我的」点家里的日子进来）：那天和第二天的忌日、做七、生日另算一回，只留在这次打开里，首句、上香钟点那行照样说（g29：40 天以外的忌日首句不提）。 */
let far: { key: string; items: Soon[] } | undefined;
let farGo: { key: string; p: Promise<void> } | undefined;
/** 那天不在存的那份里的，要另算。没记过家里人的不用。 */
export const farDay = (d: string): boolean => { const s = soonSaved(); return !!localStorage.getItem('huangli.family.v1') && !(s?.key === soonKey() && daysTo(d, s.at) < 40 && d >= s.at); };
export function withFar(d: string): Promise<void> {
  const key = `${d}\n${soonKey()}`;
  if (!farDay(d) || far?.key === key) return Promise.resolve();
  if (farGo?.key !== key) farGo = { key, p: import('./homePlan').then((m) => m.soonDays(d)).then((xs) => { far = { key, items: xs.filter((x) => (x.sang || /生日$/.test(x.name)) && x.is && !x.fest && !x.due && !x.step && !x.reno && daysTo(x.date, d) >= 0 && daysTo(x.date, d) <= 1) }; }, () => {}) };
  return farGo.p;
}
let going: { at: string; p: Promise<boolean> } | undefined;
/** 农历的那些算好存本机；几处同时要的只算一回。存下了给 true：手机存满了的，不再一遍遍重算。 */
export function loadSoon(today: string): Promise<boolean> {
  const key = soonKey(), at = `${today}\n${key}`;
  if (going?.at !== at) going = { at, p: import('./homePlan').then(async (m) => ({ items: await m.soonDays(today), ji: m.jiBefore(today) })).then((x) => { try { localStorage.setItem(SOON, JSON.stringify({ key, at: today, ...x })); return true; } catch { return false; /* 存不了：定好的日子照样倒数 */ } }).finally(() => { going = undefined; }) };
  return going.p;
}
/** 从今天起 n 天里的忌日、做七、生日，存着的那份够不够用。没填过家里人的不用算。 */
export const soonOk = (today: string, n = 8): boolean => { const s = soonSaved(); return !['huangli.family.v1', 'huangli.jia.v2', 'huangli.ta.v1'].some((k) => localStorage.getItem(k)) || (s?.key === soonKey() && daysTo(today, s.at) + Math.min(n, 40) <= 40); };
/** 不够用的先算好。每天那句、四格、提醒都先等它：新手机、隔了一个多月才开，和天天开的说同一句（第二十九批）。断网算不了的，照没有说。 */
export const withSoon = (today: string, n = 8): Promise<void> => (soonOk(today, n) ? Promise.resolve() : loadSoon(today).then(() => {}, () => {}));
/** 存的那份旧了就重算；daily：隔了天的也算旧。重算了、也存下了的给 true（手机存满了存不下，再问就一遍遍重算）。 */
export async function freshSoon(today: string, daily = false): Promise<boolean> {
  const s = soonSaved();
  if (s?.key === soonKey() && s.ji && (!daily || s.at === today)) return false;
  return loadSoon(today);
}
/** 推日子以前先过这一步：记过忌日的，刚记下、刚定了别的日子还没回过首页，存的那份是旧的，忌日当天会照推（N37g-1）。 */
export const sangReady = async (today: string): Promise<void> => { if (readFamily().some((x) => x.kind === 'ji')) await freshSoon(today).catch(() => false); };
/**
 * 给宝宝办满月、百日、周岁请客，日子和正日子不是同一天的（N19-4：一屏两个「周岁」，天数还不一样）：给正日子和这顿饭怎么叫。同一天的不用分。
 */
export function feastOf(x: { name: string; date: string; event?: EventId }): { name: string; date: string; party: string } | undefined {
  if (!x.event && !/[酒宴]|请/.test(x.name)) return undefined; // 自己记的「孙女满月」是正日子，不是请客（盲审四 v02m-5）
  const name = /满月|百日|周岁/.exec(x.name)?.[0], s = loadStore();
  const at = name && (s.sets[s.cur]?.kids ?? []).flatMap((k) => (/^\d{4}-\d{2}-\d{2}$/.test(k.birth) ? kidMarks(k.birth) : [])).find(([n, d]) => n === name && d !== x.date && Math.abs(daysTo(d, x.date)) <= 45)?.[1];
  return at ? { name, date: at, party: party(x.name) } : undefined;
}
const party = (n: string) => (/[酒宴]$|请客/.test(n) ? n : `${n}请客`);
/** 刚过去七天里的忌日、做七（19-E）。 */
export const jiPast = (): string[] => { const s = soonSaved(); return s?.key === soonKey() ? s.ji ?? [] : []; };

/** 办完第二天先问它的大事。 */
const BIG_DONE = new Set<ReturnType<typeof chainOf>>(['cert', 'engage', 'wed', 'move', 'open']);
/** 该打生日电话的那天，照这会儿的钟点写（N34i-1）：过了合适的钟点，名字换回生日，点进去看那天。 */
const callLine = (x: { who: string; date: string }, today: string): Partial<LineItem> => { const { say, note } = birthLine(x, today, new Date().getHours() /* 打电话照自己手上的钟 */); return { say, ...(note ? { name: `${x.who}生日`, is: true, note, hash: `#/wode?d=${x.date}` } : {}) }; };
/** 家里的日子平常提前几天上来；比定好的头一件还近的，谁近先说谁（r19-4：忌日还有 8 天没提，只说「立碑还有 61 天」）。宝宝满月、百日不放进来：撕页里「小满第 24 天，满月还有 6 天」已经说了，同一屏不说两遍。 */
export function lineItems(today: string, soon: Soon[] = []): LineItem[] {
  const born = bornAsk(today);
  const asked: LineItem[] = [
    ...askList(today).filter((x) => x.event !== 'anchuang' || !comingDates('').some((y) => y.date === x.date && (y.event === 'banjia' || y.event === 'jiaqu')) /* 搬家、结婚当天的床，不另问一遍 */).map((x) => askItem(x, today)),
    ...(born ? [{ key: 'born', name: '宝宝出生了吗？', date: born.date, sang: false, hash: '#/today?jia=1', ask: 'born' as const, of: '宝宝出生' }] : []),
  ];
  // 出成绩当天就能记面试（那一条点开有），往后三天再问一声（N29-10）
  const passed = openDates(today).some((x) => (x.event === 'kaoshi' && !/补考$/.test(x.name) /* 一门没过，别门照问 */) || x.event === 'shangren' /* 入职都定了，就是过了（N01f-2） */) ? [] : (readKept().next ?? []).filter((x) => RESULT.test(x.name) && !SCHOOL.test(x.name) /* 期末考不问过没过（N22f-1） */ && x.date < today && ((w) => (w?.startsWith('wait|') ? w.slice(5) <= today && daysTo(today, w.slice(5)) <= 3 : w !== 'x' && daysTo(today, x.date) <= 3))(readAsk()[`${x.name}|${x.date}`]) && daysTo(today, x.date) <= 21);
  asked.push(...passed.map((x): LineItem => ({ key: `pass|${x.name}|${x.date}`, name: `${x.name}了吗？`, date: x.date, sang: false, hash: '#/pick?e=kaoshi&huan=1', ask: 'pass', of: x.name })));
  asked.push(...owing().filter((x, i, xs) => x.date <= today && daysTo(today, x.date) <= DEBT_DAYS && (x.date < today || nowClock().h >= 18) /* 当天白天还没到问的时候（32i-6） */ && xs.findIndex((y) => y.date === x.date) === i)
    .map((x): LineItem => ({ key: `debt|${x.date}`, name: `${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日你记下的事，办了没有？`, date: x.date, sang: false, hash: '#/wode', ask: 'debt', of: x.name })));
  const after = comingDates('').filter((x) => x.date <= today && (daysTo(today, x.date) <= ASK_DAYS || ((a) => a?.startsWith('wait|') && a.slice(5) <= today && daysTo(today, a.slice(5)) <= ASK_DAYS)(readAsk()[dayKey(x)])) && (x.date < today || !!answerOf(x) || nowClock().h >= 18) && nextUp(x)).reverse();
  asked.push(...after.map((x): LineItem => ({ key: `next|${x.key}`, name: nextSay(x), date: x.date, sang: false, hash: x.hash, event: x.event, ask: 'next', of: x.name })));
  asked.push(...termAsk(today).map((x): LineItem => ({ key: `term|${x.key}`, name: '开学哪天？', date: x.date, sang: false, hash: x.hash, event: x.event, ask: 'next', of: x.name })));
  asked.push(...soon.filter((x) => x.ask).map(({ show: _, ...x }): LineItem => ({ ...x, key: `soon|${x.name}|${x.date}`, sang: false })));
  // 连着考几天的同一场，写成一条（r06h-2：「还有 3 天」「还有 4 天」一样的单子列两遍）
  const open = openDates(today), runOn = (x: Coming): Coming[] => { const y = x.event === 'kaoshi' && !/面试|见工/.test(x.name) && open.find((v) => v.event === x.event && v.name === x.name && v.date === shift(x.date, 1)); return y ? [x, ...runOn(y)] : [x]; };
  const own = open.filter((x) => !(x.sang && soon.some((v) => v.sang && v.date === x.date && sameSang(v.name, x.name))) /* 「亲人头七」写了，不再写「头七」（盲审 s10） */ && !(x.event === 'kaoshi' && open.some((v) => v.date === shift(x.date, -1) && runOn(v).length > 1)) && !after.some((y) => y.key === x.key) && !asked.some((y) => y.ask === 'after' && y.key === `ask|${x.key}`) && !asked.some((y) => y.ask === 'debt' && x.name === DEBT && y.date === x.date) /* 上面已经在问 */ && !(memoOf(x) && daysTo(x.date, today) > 90) /* 合同五年后到期，不天天占着头一行，「我的」里照样在（r26d-2） */);
  // 每周都出车的，今天、明天有就写一行，不用一趟趟登记（N12-3）
  const cars = [...(nowClock().h < 18 ? [today] : []) /* 晚上只说明天那趟（盲审六 x25f-11） */, shift(today, 1)].filter((d) => driveDay(d) && !own.some((x) => x.event === 'chuxing' && x.date === d)).map((d): LineItem => ({ key: `drive|${d}`, name: '出车', date: d, sang: false, hash: `#/pick?e=chuxing&m=${d.slice(0, 7)}&d=${d}` })); // 点开就能改每周哪几天、几点走（N12-B）
  // 同一件事不说两遍（N19-4）：生日记在家里、又定了哪天请客的，并成一句
  const fed = new Set<Soon>();
  const feast = (x: { name: string; date: string; event?: EventId }): { say?: string; run?: true } => {
    const s = x.event === 'yanke' && /生日|寿/.test(x.name) ? soon.find((v) => /生日|寿/.test(v.name) && v.hash.startsWith('#/wode') && v.date !== x.date && Math.abs(daysTo(v.date, x.date)) <= 21) : undefined;
    if (s) fed.add(s);
    const f = s ? { name: s.name, date: s.date, party: party(x.name) } : feastOf(x);
    const n = daysTo(x.date, today), run = runOn(x as Coming);
    if (run.length > 1) return { run: true, say: `${leftSay(x.name, n)}，考${run.length === 2 ? '两' : run.length}天（${run.map((v) => Number(v.date.slice(8))).join('、')} 日）` };
    return !f ? {} : { say: f.date > today ? `${leftSay(f.name, daysTo(f.date, today), !!s)}，${n > 1 ? `${n} 天后` : n ? '明天' : '今天'}请客` : leftSay(f.party, n) };
  };
  const all: LineItem[] = [
    ...cars,
    ...own.map((x) => { const { key, name, date, sang, hash, event } = x, m = memoOf(x), back = !event && !sang && daysTo(date, today) <= 14 ? giftBack(name) : '', note = [m && daysTo(date, today) <= Math.max(1, m.at[0]) ? (date !== today ? m.say : /(成绩|结果)$/.test(name) ? '' /* 当天那句在首句里，这里只问出了没有 */ : m.day ?? m.say) : '' /* 到了要说的那几天才说（L01-X） */, back].filter(Boolean).join('。'); return { key, name, date, sang, hash, event, ...(x.guest ? { guest: true as const } : {}), ...(note ? { note } : {}), ...((o) => (o ? { say: scoreOf(name) + o } : ((f, t) => (f.say || !t ? f : { say: t }))(feast({ name, date, event }), thereSay(x, today))))(outOf(x, today)) }; }),
    ...soon.filter((x) => !fed.has(x) && ((t) => (x.show <= t || (x.hash.startsWith('#/wode') && x.date <= (own[0]?.date ?? ''))) && x.date >= t)(isHome(x) ? hereDay(today) : today) && !answerOf(x) /* 点过「验过了」的收走（N24g-2） */).map(({ show: _, call, ...x }) => { const t = isHome(x) ? hereDay(today) : today; return { ...x, key: `soon|${x.name}|${x.date}`, sang: !!x.sang, ...(call && x.date === t ? callLine(call, t) : t !== today ? { say: ((n) => (n > 1 ? `${mdOf(x.date)}是${x.name}` : `你这边${leftSay(x.name, n, x.sang || x.is)}`))(daysTo(x.date, t)) /* 同一屏的「明天」是办事地的：写日子、写明是你这边，不像差了一天（盲审六 x38m-2） */ } : {}) }; }),
  ].sort((a, b) => a.date.localeCompare(b.date)).filter((x, i, xs) => xs.findIndex((y) => y.name === x.name && y.date === x.date) === i);
  // 今天、明天的最前，再是等着答的，别的照日子，近的先（r12-N4、r11-B3：134 天后的婚礼压住 44 天后的出门）；手术、婚礼、考试排不到头一条的，小字里一直写着（10-O、N04-14）；过节的排最后
  const big = all.filter((x) => (/术$|考试|面试/.test(x.name) && !memoOf(x)) || x.event === 'kaoshi' || (x.event === 'jiaqu' && x.name !== '领证'));
  const near = all.filter((x) => !x.fest && daysTo(x.date, today) <= 1);
  const hold = heldDates(today).filter((x) => x.now).map((x): LineItem => ({ key: `hold|${x.event}|${x.date}`, name: `你看过${dayOf(x.date, today)}${x.name}，定不定？`, date: x.date, sang: false, hash: x.hash, event: x.event, ask: 'hold', of: x.name }));
  const rest = all.filter((x) => !near.includes(x)).map((x) => (big.includes(x) ? { ...x, big: true as const } : x));
  const soonBig = rest.filter((x) => x.big && daysTo(x.date, today) <= 14); // 半个月里要手术、考试、办婚礼的，还是在问话前面
  // 问了三天没人理的，让到往后的日子后面去（r37-5：十天前的出门压着妈妈的生日）
  const old = asked.filter((x) => x.ask === 'after' && daysTo(today, x.date) > 3), fresh = asked.filter((x) => !old.includes(x));
  // 夹在考试、手术前头的（五天后孩子生日），照日子排，不藏进「另有几件」（N22f-3）
  const upto = soonBig.at(-1)?.date ?? '', head = rest.filter((x) => !x.fest && (soonBig.includes(x) || x.date < upto));
  // 给婚礼、搬家安的床，跟在那件事下面，临到前三天才提上来（N04-14：惦记的是婚礼）
  const isBed = (x: LineItem) => x.event === 'anchuang' && !x.ask && daysTo(x.date, today) > 3;
  const forBed = (b: LineItem) => all.find((w) => (w.event === 'jiaqu' || w.event === 'banjia') && w.name !== '领证' && w.date > b.date && daysTo(w.date, b.date) <= 35);
  const now = fresh.filter((x) => x.date === today); // 今天刚办完的，先问它
  // 大事办完第二天，先接昨天那件（恭喜、顺不顺），明天的回门排第二；今天有事、明天就是考试手术的，还是那件在前（D-0047 第 154 条）
  const yes = near.some((x) => x.date === today || big.includes(x)) ? [] : fresh.filter((x) => x.ask === 'after' && x.date === shift(today, -1) && BIG_DONE.has(chainOf(x.of!, x.event)));
  return [...now, ...yes, ...near, ...head, ...fresh.filter((x) => x.date !== today && !yes.includes(x)), ...hold, ...rest.filter((x) => !x.fest && !head.includes(x)), ...old, ...rest.filter((x) => x.fest)]
    .flatMap((x, _, xs) => (isBed(x) && forBed(x) ? [] : [x, ...(x.ask ? [] : xs.filter((b) => isBed(b) && forBed(b)?.key === x.key))]));
}
/** 两位同一天生日：「六妹和舅舅的农历生日」，后半截只说一遍，两个人都写得下（盲审六 x13m-1）。 */
export const twoNames = (xs: string[]): string => { const s = xs.length === 2 ? /的(?:农历生日|生日|忌日)$/.exec(xs[0])?.[0] : ''; return s && xs[1].endsWith(s) ? `${xs[0].slice(0, -s.length)}和${xs[1]}` : xs.join('、'); };
/** 那一行怎么写：同一天的合成一句，太长的只写头一件；more 是「另有几件」；soon：今天、明天还有别的事，不收进「另有」里。一件都没有给 null。 */
export function lineOf(xs: LineItem[], today: string): { say: string; date: string; first: LineItem; more: number; soon?: string } | null {
  const a = xs[0];
  if (!a) return null;
  // 人还没出发，不倒数返程，只写哪天回来（25h-6）
  const back = !a.ask /* 已经走了、正问顺不顺利的不算：「明天昨天回国，路上顺利吗？」 */ && a.event === 'chuxing' && a.name !== '返程' ? xs.find((x) => x.name === '返程' && x.date > a.date) : undefined;
  if (back && xs.length === 2) return { say: leftSay(a.name, daysTo(a.date, today)), date: a.date, first: a, more: 1, soon: `${Number(back.date.slice(5, 7))}月${Number(back.date.slice(8))}日返程` };
  const bigSay = ((x) => (x && !isSecret(x.name, x.event) ? leftSay(x.name, daysTo(x.date, today), x.sang || x.is) : undefined))(((big) => (big && daysTo(big.date, today) > 60 ? xs.find((x) => !x.ask && !!x.event && x.date > a.date && x.date < big.date && !isSecret(x.name, x.event)) : undefined) ?? big)(xs.find((x) => x.big && x.date !== a.date))); // 婚礼还在两个月开外的，当中先办的那件排前面（盲审六 x19m-6：47 天后的搬家收在「还有 2 件」里）
  if (a.ask) return { say: a.name, date: '', first: a, more: xs.length - 1, soon: ((x) => x && leftSay(x.name, daysTo(x.date, today), x.sang || x.is))(xs.find((x) => !x.ask && !x.fest && !isSecret(x.name, x.event) && daysTo(x.date, today) <= 1)) /* 明天的回门不收进「另有 1 件」 */ ?? bigSay };
  const far = (x: LineItem) => (!!x.event && !!dayGap(x.event, today)) || homeFar(x, today); // 单按国内时间定的，那边的今天不是这边的今天：不和同一天的别的事并成一句「明天」（v19m-1）
  const same = far(a) ? [a] : xs.filter((x) => !x.ask && x.date === a.date && x.sang === a.sang && !far(x));
  let n = same.length;
  while (n > 1 && twoNames(same.slice(0, n).map((x) => x.name)).length > 12) n--;
  // 求子、看病、辞职这类，最上面这行也不写是什么，点开才看得到（N23-2）
  if (isSecret(a.name, a.event)) return { say: hushLeft(daysTo(a.date, today)), date: a.date, first: a, more: xs.length - 1 };
  if (n > 1 && same.some((x) => isSecret(x.name, x.event))) n = 1;
  const crowd = n < same.length && same.every((x) => x.guest) ? crowdSay(same.map((x) => x.name)) : ((d) => (d?.n === same.length ? d.t : ''))(n < same.length ? shopsSay(same.map((x) => x.name)) : null);
  if (crowd) n = same.length;
  const said = same.slice(0, n);
  // 只剩一件的直接写是哪件，不写「另有 1 件」（r36c-4：搬家藏在奶奶生日后面）
  // 剩下的全是过节的，只写在国外过年这周哪件，腊八、小年点开看
  const left = a.todo && xs.every((x) => x.fest) ? [] : xs.slice(n), nian = left.every((x) => x.fest) ? left.find((x) => x.todo) : undefined, other = nian ?? (left.length === 1 ? left[0] : undefined), only = other && !other.ask && !isSecret(other.name, other.event) && !same.includes(other) ? (other.todo ? (/^小年：/.test(other.todo) ? other.todo.replace(/^小年：/, a.name.includes('小年') ? '' : '小年：') : /：/.test(other.todo) ? other.todo.replace(/^.*：/, '过年：') : `除夕，${other.todo}`) : far(other) && other.say ? other.say : leftSay(other.name, daysTo(other.date, today), other.sang || other.is)) : undefined;
  // 同一天还有几件没写出来的，和往后的分开数（盲审七 y26f-2：当天早上「另有 7 件」，看不出今天还有看牙）
  const rest = crowd ? [] : left.filter((x) => !x.ask && x.date === a.date && !far(x)), late = left.length - rest.length;
  if (rest.length && left.length > 1 && !a.say && daysTo(a.date, today) >= 0 && daysTo(a.date, today) <= 1) return { say: leftSay(twoNames(said.map((x) => x.name)), daysTo(a.date, today), a.sang || said.every((x) => x.is)), date: a.date, first: a, more: 1, soon: `${rest.length === 1 && !isSecret(rest[0].name, rest[0].event) ? `还有${rest[0].name}` : `当天还有 ${rest.length} 件`}${late > 0 ? `，往后 ${late} 件` : ''}` };
  if (n === 1 && a.say) return { say: a.say, date: a.date, first: a, more: xs.length - 1, ...((a.is === undefined || !a.key.startsWith('soon|')) && !outOf(a, today) ? {} : { soon: bigSay ?? only }) /* 打生日电话那天，过年这周哪件照旧写在后面 */ };
  return { say: leftSay(crowd || twoNames(said.map((x) => x.name)), daysTo(a.date, today), a.sang || said.every((x) => x.is)), date: a.date, first: a, more: nian ? 1 : left.length, soon: n === 1 && /拜天公$/.test(a.name) && daysTo(a.date, today) === 1 ? '今晚 11 点以后摆供' /* 初八夜里的事，等到「明天」就晚了（盲审四 v17m-1） */ : daysTo(a.date, today) > 1 ? ((x) => x && (far(x) && x.say) || x && leftSay(x.name, daysTo(x.date, today), x.sang || x.is))(xs.find((x) => !x.ask && !x.fest && daysTo(x.date, today) <= 1)) ?? bigSay ?? only : bigSay ?? only };
}
/** 页面用：定了、去掉了、点了「办完了」都跟着变。 */
export function useOpen(today: string): Coming[] {
  const [, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((x) => x + 1);
    const evts = ['huangli:picked', AFTER_EVT, 'storage'];
    for (const e of evts) window.addEventListener(e, on);
    return () => { for (const e of evts) window.removeEventListener(e, on); };
  }, []);
  return openDates(today);
}
/** 在国外的，过年前七周头一行总有「除夕还有几天」：农历那份还没算好就先摆上，免得后来插进一行把下面顶开。单子上动过手的（做好了、不用这张），等算好的那份。 */
const nianFirst = (today: string): Soon[] => {
  const spring = !nianLocal() && !localStorage.getItem('huangli.abroad.v1') && nextSpring(today, 1), n = spring ? daysTo(spring, today) - 1 : -1;
  return n >= 0 && n <= 46 ? [{ name: '除夕', date: shift(today, n), show: today, is: true, fest: true, hash: '#/guonian', todo: '一周做一件' }] : [];
};
/** 首页用这个。农历的那些第一次要算一下，算好存本机，以后首帧就有。 */
export function useLine(today: string): LineItem[] {
  const [n, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((x) => x + 1);
    const evts = ['huangli:picked', 'huangli:jia', 'huangli:ta', 'huangli:follow', DRIVE_EVT, FAMILY_EVT, AFTER_EVT, 'storage'];
    for (const e of evts) window.addEventListener(e, on);
    return () => { for (const e of evts) window.removeEventListener(e, on); };
  }, []);
  const key = soonKey();
  const saved = soonSaved();
  const ok = saved?.key === key;
  useEffect(() => {
    if (ok && saved?.at === today && saved.ji) return;
    let live = true;
    const go = () => freshSoon(today, true).then((did) => { if (live && did) tick((x) => x + 1); }, () => {});
    // 什么都没存过的，这里只有应景的几天（除夕那行 nianFirst 已给）：算它要下两百多 KB，不和日签、时辰抢
    const off = eager() /* 先摆着第一屏的也马上算：等它那一行对上才换得过去 */ ? void go() : afterFirstView(() => inTurn(go));
    return () => { live = false; off?.(); };
  }, [today, key, ok, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return lineItems(today, ok ? saved!.items : nianFirst(today));
}
