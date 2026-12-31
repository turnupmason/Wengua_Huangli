/** 定好的日子（「就定这天」）：一件事可以定几天（考两天、去程回程，D-0039），只存在这台设备；今日页照着倒数。 */
import { monthly, readLast, setLastEvent, writeLast } from './lastEvent';
export { monthly, setLastEvent };
import { AFTER, answerOf, read } from './answers';
import { useEffect, useState } from 'react';
import { EVENT_LIST, eventWhere, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { OWN, isOwnOne, sameErrand } from '../domain/after';
import { dayName, nameWith, shopOf } from '../domain/countdown';
import { folkOn } from '../domain/familyDays';
import { ZUOQI_LABELS } from '../domain/zuoqiLabels';
import { isSang } from '../domain/eventGroup';
import { asName, fieldHelp, helpKind, helpOn, isUnsure } from '../domain/helpGate';
import { toldOf, type Told } from '../domain/told';
import { clearGo } from './driveStore';
import { loadStore, placeAsks, placeFrom, readPlace, shopHour, type Jia } from './jia';

const KEY = 'huangli.picked.v1';
/** 每一天另记的（键「事|日期」）：n 用户看到的叫法（领证）；t 定的时候的等级、s 那时按谁算的、j 那时用的哪一套「我家」，改了资料拿来对；a 哪天定下的（当天不发「还有 7 天」）。 */
export const INFO = 'huangli.picked.info.v1';
export const EVT = 'huangli:picked';
/** 每件事定了哪几天，早的在前。 */
export type Picked = Partial<Record<EventId, string[]>>;
export interface Info { /** 定下以后发给过人 */ u?: 1; /** 发出去以后又换了日子：发的是哪天 */ f?: string; /** 换过日子：手机日历里还留着的旧那天 */ o?: string; /** 放进过手机日历 */ c?: 1; /** 那条换过一回 */ w?: 1; /** 那条里写的钟点（没有钟点是空串），后来算的不一样好叫人换掉（r36-A） */ h?: string; /** 等级变好的那句哪天看过，第二天起不再说（N21-6） */ v?: string; /** 对方发来的那条链接（签过名的一串，只有生肖）：等级、钟点照他那边的说 */ g?: string; /** 有几处房子的：按哪一处挑的，'' 是家 */ at?: string; /** 给谁办的（「为谁办」的记号）：几个孩子各上各的学，改了一个别的不跟着变 */ by?: string; n?: string; /** 自己起的叫法认不出是店名、人家、地方的：原话只在「改名字」那格和「我的」那一行，别处照原来的事名（mang5b） */ r?: string; t?: string; s?: string; j?: string; a?: string }

const readJson = (key: string): Record<string, unknown> => {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  } catch { return {}; }
};
export const infos = () => readJson(INFO) as Record<string, Info>;
/** 定的那天按哪一处算：定的时候记下的那处。没记的（以前存的、旧文件里的）看名字开头写的是哪套；以前定的、那一处改名删掉了的给 undefined，照眼下选的。跟着备份、账号走（keep.ts pickwho）。 */
export function placeAt(e: EventId, d: string, j: Jia): string | undefined {
  if (!placeAsks(j, e)) return undefined;
  const { at, n = '' } = infos()[`${e}|${d}`] ?? {}, ps = j.places!.map((p) => p.name).filter(Boolean);
  // 定的时候还没填朝向、点了「不看房子」的，不算说过是哪一处：后来填了，跟着眼下选的那处算（盲审七 y01f-1）
  return at !== undefined && (at ? ps.includes(at) : shopHour(e) || (!!j.shan && !j.noHouse)) ? at : ps.find((p) => n.startsWith(p)) ?? (n.startsWith(HOME) ? '' : undefined);
}
const HOME = '家里';
/** 有两处以上房子的，名字前面写上是哪一处（「滨江那套安床」「家里安床」）；只有一处的、开业签约不写，搬回家不叫「家里搬家」。 */
const placeWord = (e: EventId, at: string | undefined, j: Jia): string => (at === undefined || shopHour(e) || (j.places?.length ?? 0) + (j.shan && !j.noHouse ? 1 : 0) < 2 ? '' : at ? (fieldHelp(at) ? '' : at) : e === 'banjia' || !j.shan || j.noHouse ? '' : HOME);
/** 去掉名字前面的哪一处。 */
const bare = (n: string, at?: string): string => { const w = at || HOME; return n.startsWith(w) && n !== w ? n.slice(w.length) : n; };
/** 两件事是不是同一处房子的：给了日子的照定的时候那处，没给的照眼下选的；有一头不知道的算同一处。 */
export function sameHouse(a: { event?: EventId; date?: string }, b: { event?: EventId; date?: string }): boolean {
  const s = loadStore(), j = s.sets[s.cur] ?? {}, of = ({ event: e, date }: typeof a) => (!e || shopHour(e) || !placeAsks(j, e) ? undefined : date ? placeAt(e, date, j) : placeFrom(readPlace(), j, e)), p = of(a), q = of(b);
  return p === undefined || q === undefined || p === q;
}
/** 以前一件事存一个日期（字符串），照读。 */
export function readPicked(): Picked {
  return Object.fromEntries(Object.entries(readJson(KEY)).filter(([e]) => EVENT_LIST.some((v) => v.id === e))
    .map(([e, v]) => [e, [...new Set((Array.isArray(v) ? v : [v]).map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))))].sort()]).filter(([, ds]) => ds.length));
}
/** 同一天有同一类的两件（领证和婚礼、订婚和过大礼、两家店）：叫法接成一串，中间一个制表符，跟账号的那份照样存得进，旧版念成「婚礼 领证」。
 * shortcut: 等级、加没加过日历这几样两件共用一份；要各记各的，得把存法从「事|日期」改掉。 */
const SEP = '\t';
const basicName = (e: EventId): string => dayName(e, showLabel(EVENT_LIST.find((v) => v.id === e)!.label));
/** 这天记着的几件各叫什么；平常只有一件。 */
export const calledAll = (e: EventId, d: string): string[] => { const xs = infos()[`${e}|${d}`]?.n?.split(SEP) ?? []; return xs.length > 1 ? [...new Set(xs.map((n) => plainOf(n) ?? basicName(e)))] : [calledAs(e, d)]; };
/** 同一类里也是两件事，放在同一天要各记一条。 */
export const apart = (e: EventId, a: string, b: string): boolean => (e === 'jiaqu' ? (a === '领证') !== (b === '领证') : (isOwnOne(a) || isOwnOne(b) ? a !== b : !sameErrand(a, b)) || (!!shopOf(a) && !!shopOf(b) && shopOf(a) !== shopOf(b)));
/** 领证排后面：没说是哪件的，当婚礼看。 */
const joinNames = (xs: string[]) => [...xs].sort((a, b) => Number(a === '领证') - Number(b === '领证')).join(SEP);
/** more.on：要加的是哪天（那天已经记着别的一件时，两件都留）；more.who、more.stay：从这几天挪走的只是叫 who 的那一件，另一件还在那天。 */
function save(event: EventId, dates: string[], name?: string, r?: string, more: { on?: string; who?: string; stay?: string[] } = {}): boolean {
  const { [event]: old = [], ...rest } = readPicked();
  const s = loadStore(), j = s.sets[s.cur] ?? {}, at = placeAsks(j, event) ? placeFrom(readPlace(), j, event) : undefined, w = placeWord(event, at, j), plain = basicName(event);
  // 自己写了是哪家店、谁家的不动；换一天的带着原来那套的名字，先去掉
  const from = old.find((d) => !dates.includes(d) && infos()[`${event}|${d}`]?.at !== undefined), n0 = name && from ? bare(name, infos()[`${event}|${from}`]!.at) : name;
  const n = w && (!n0 || n0 === plain || !n0.endsWith(plain)) ? nameWith(event, n0 || plain, w) : n0 !== name && n0 === plain ? undefined : n0;
  const all: Picked = { ...rest, ...(dates.length ? { [event]: dates } : {}) };
  const info = Object.fromEntries(Object.entries(infos()).filter(([k]) => { const [e, d] = k.split('|'); return all[e as EventId]?.includes(d); }));
  // 换了一天，旧的那天放进过手机日历：记在新的这天上，说到删了为止（r12-N1）
  const stay = more.stay ?? [], left = old.find((d) => (!dates.includes(d) || stay.includes(d)) && infos()[`${event}|${d}`]?.c) ?? old.map((d) => infos()[`${event}|${d}`]?.o).find((x) => x && !dates.includes(x));
  // 发给过人的，换了日子再发要说是改期（盲审六 x58f-2）
  const gone = old.filter((d) => !dates.includes(d)), told = gone.find((d) => infos()[`${event}|${d}`]?.u) ?? gone.map((d) => infos()[`${event}|${d}`]?.f).find((x) => x && !dates.includes(x));
  for (const d of dates) if (!old.includes(d)) info[`${event}|${d}`] = { ...(n ? { n } : {}), ...(at !== undefined ? { at } : {}), ...((by) => (by ? { by } : {}))(gone.length === 1 && infos()[`${event}|${gone[0]}`]?.by), ...(r ? { r } : {}), a: nowClock().day, ...(left ? { o: left } : {}), ...(told ? { f: told } : {}) };
  for (const d of stay) info[`${event}|${d}`] = { ...info[`${event}|${d}`], n: calledAll(event, d).filter((x) => x !== more.who).join(SEP) };
  const { on } = more, had = on && old.includes(on) ? calledAll(event, on) : [], nn = n ?? plain;
  // 换过来的那件，原来那天已经去掉了：名字不一样就一定要留下，不能换着换着没了（盲审七 y03m-1）
  const both = had.length > 0 && !had.includes(nn) && (gone.length || stay.length ? true : had.every((x) => apart(event, x, nn)));
  if (both) info[`${event}|${on}`] = { ...info[`${event}|${on}`], n: joinNames([...had, nn]), c: undefined, h: undefined, w: undefined, ...(left ? { o: left } : {}), ...(told ? { f: told } : {}) };
  const was = localStorage.getItem(KEY);
  try {
    // 只有一天的仍存成一个日期，旧版也读得懂
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries((Object.entries(all) as [EventId, string[]][]).map(([e, ds]) => [e, ds.length > 1 ? ds : ds[0]]))));
    localStorage.setItem(INFO, JSON.stringify(info));
  } catch {
    try { if (was === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, was); } catch { /* 原来就存得下的 */ }
    return false; // 说没存下，就真的一样没动
  }
  if (event === 'chuxing') clearGo(old.filter((d) => !dates.includes(d)));
  window.dispatchEvent(new Event(EVT));
  // 办过、去掉以后又定同一天的，是重新定的：上回答的「办完了」不算（盲审五 w02m-1）
  const ans = read(AFTER), again = dates.filter((d) => !old.includes(d) && ans[`${calledAs(event, d)}|${d}`]), dead = [...again.map((d) => `${calledAs(event, d)}|${d}`), ...(both && ans[`${nn}|${on}`] ? [`${nn}|${on}`] : [])];
  if (dead.length) try { localStorage.setItem(AFTER, JSON.stringify(Object.fromEntries(Object.entries(ans).filter(([k]) => !dead.includes(k))))); } catch { /* 清不掉就照旧 */ }
  // 定下时就记住等级，以后改了「我家」好对；断网记不下的，下次打开今日页再记
  if (dates.length) void import('./pickedCheck').then((m) => m.pickChanges()).catch(() => {});
  return true;
}
/** 放进过手机日历的（或就是从日历点回来的）那一天：不再给「加到日历」（r02-M）。没定下的不记。 */
export const inCal = (e: EventId, d: string): boolean => !!infos()[`${e}|${d}`]?.c;
/** 已定的这天发出去过。 */
export function markSent(e: EventId, d: string): void {
  const all = infos(), k = `${e}|${d}`;
  if (readPicked()[e]?.includes(d) && !all[k]?.u) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], u: 1 } })); } catch { /* 记不下：下回少说一句改期 */ }
}
/** 上回发出去的是哪天，后来改到 d 的。 */
export const sentOld = (e: EventId, d: string): string | undefined => infos()[`${e}|${d}`]?.f;
/** 对方发来、点了「就定这天」的：他那边的等级、钟点，往后两台手机一个说法（r12h-1）。 */
export const toldAt = (e: EventId, d: string): Told | null => toldOf(infos()[`${e}|${d}`]?.g ?? '');
export function markTold(e: EventId, d: string, g: string): void {
  const all = infos(), k = `${e}|${d}`;
  if (readPicked()[e]?.includes(d)) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], g } })); window.dispatchEvent(new Event(EVT)); } catch { /* 记不下：照自己这边算 */ }
}
/** 定的这天是给谁的；没单记的照这件事眼下选的。跟着备份、账号走（keep.ts pickwho）。 */
export const whoAt = (e: EventId, d: string): string | undefined => infos()[`${e}|${d}`]?.by;
/** 「为谁办」从 was 改成 now：正看的 on 跟着改，别的几天没单记的照原来那位记住（盲审七 y26f-4：点一下老大，老二那天也改按老大算）。 */
export function keepWho(e: EventId, on: string | null, was: string | undefined, now: string | undefined): void {
  const all = infos(), ds = readPicked()[e] ?? [];
  if (!ds.length) return;
  for (const d of ds) { const k = `${e}|${d}`, by = d === on ? now : all[k]?.by ?? was; if (by) all[k] = { ...all[k], by }; }
  try { localStorage.setItem(INFO, JSON.stringify(all)); window.dispatchEvent(new Event(EVT)); } catch { /* 记不下：照眼下选的 */ }
}
export const calHour = (e: EventId, d: string): string | undefined => infos()[`${e}|${d}`]?.h;
/** 日历里那条已经换过一回（r36d-2：刚换好，红框还叫人去换）。 */
export const calSwapped = (e: EventId, d: string): boolean => !!infos()[`${e}|${d}`]?.w;
/** 手机日历里还留着的旧那天；ok：说删好了。 */
export const oldCal = (e: EventId, d: string): string | undefined => infos()[`${e}|${d}`]?.o;
export function clearOldCal(e: EventId, d: string): void {
  const { [`${e}|${d}`]: x, ...rest } = infos();
  if (x) try { localStorage.setItem(INFO, JSON.stringify({ ...rest, [`${e}|${d}`]: { ...x, o: undefined } })); } catch { /* 下次再说一回 */ }
}
export function markCal(e: EventId, d: string, h?: string): void {
  const all = infos(), k = `${e}|${d}`;
  if (readPicked()[e]?.includes(d) && (!all[k]?.c || h !== undefined)) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], c: 1, ...(h !== undefined ? { h } : {}), ...(all[k]?.c ? { w: 1 } : {}) } })); if (all[k]?.c) window.dispatchEvent(new Event(EVT)); } catch { /* 记不下，下次再问 */ }
}
/** 换成这一天（这件事原来定的都换掉）；date 为 null：这件事不定了。name：页面上的叫法（「领证」），和事项同名的不用给。存不了（无痕、满了）返回 false。 */
export const setPicked = (event: EventId, date: string | null, name?: string): boolean => save(event, date ? [date] : [], name);
/** 再加一天，原来的留着。 */
/** out：换掉的那几天，和新的一次存：分两次存，旧那天放进过手机日历的记号就没了（r12-N1）。没另给叫法的，照原来那天的叫：「回老家」换一天还叫「回老家」。 */
/** who：换的是叫什么的那件；那天还有别的一件的，只挪走它。 */
export function addPicked(event: EventId, date: string, name?: string, out: string[] = [], who?: string): boolean {
  const stay = who ? out.filter((d) => d !== date && calledAll(event, d).length > 1 && calledAll(event, d).includes(who)) : [], all = infos();
  return save(event, [...new Set([...(readPicked()[event] ?? []).filter((d) => !out.includes(d) || stay.includes(d)), date])].sort(),
    name ?? (stay.length ? (who === basicName(event) ? undefined : who) : out.map((d) => all[`${event}|${d}`]?.n).find(Boolean)), name || stay.length ? undefined : out.map((d) => all[`${event}|${d}`]?.r).find(Boolean), { on: date, who, stay });
}
/** 改这一天的叫法（homeLine.ts renameDay 用），日子和等级不动。手机日历里那条还是旧名字：算没放过，好再放一次换掉。 */
export function namePicked(e: EventId, d: string, name: string, was?: string): boolean {
  const all = infos(), k = `${e}|${d}`, xs = calledAll(e, d), n = xs.length > 1 && was ? joinNames([...new Set(xs.map((x) => (x === was ? name : x)))]) : name;
  try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], n, c: undefined, h: undefined, w: undefined } })); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 没当成名字的原话记在这一天上；空的去掉。 */
export function noteRaw(e: EventId, d: string, r?: string): void {
  const all = infos(), k = `${e}|${d}`;
  if (readPicked()[e]?.includes(d) && (all[k]?.r ?? '') !== (r ?? '')) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], r: r || undefined } })); window.dispatchEvent(new Event(EVT)); } catch { /* 记不下：只少那一小行 */ }
}
/** 以前存下的叫法里有像求助的，也不往外写（mang5b）。 */
const plainOf = (n: string | undefined): string | undefined => (n && !fieldHelp(n) ? n : undefined);
/** 记下的日子里名字像求助的：不倒数、不进提醒（mang5b）。QUIET 那一组是家里的日子写的，另列一行（ui/FamilyDays.tsx）。 */
export const QUIET = 'quiet';
const heard = new Map<string, boolean>();
const sos = (n: string): boolean => { if (!heard.has(n) && helpOn()) { const k = helpKind(n); heard.set(n, k ? /^(?:life|hurt|harm|wound|assault|bleed|poison|shock)$/.test(k) : isUnsure(n)); } return heard.get(n) ?? false; };
/** 定好的这一天叫什么：他写的（旺角店开业、高数考试），没写就是这件事平常的叫法。首页、我的、提醒、手机日历、单子都读这一个。没写、自家开店的日课单上有店名的，照单子叫（34h-1）。 */
export const calledAs = (e: EventId, d: string): string => plainOf(infos()[`${e}|${d}`]?.n?.split(SEP)[0]) ?? Object.values(readKept()).flatMap((xs) => xs.filter((x) => x.date === d && (keptEvent(x.name)?.id ?? (x.name === '装修开工' ? 'zhuangxiu' : '')) === e && shopIn(xs, x)).map((x) => keptName(x.name, shopIn(xs, x))))[0] ?? basicName(e);
/** 去掉其中一天；那天有两件的，只去掉叫 name 的那件。 */
export const dropPicked = (event: EventId, date: string, name?: string): boolean => {
  const two = !!name && calledAll(event, date).length > 1;
  return two && !calledAll(event, date).includes(name) ? true : save(event, (readPicked()[event] ?? []).filter((d) => two || d !== date), undefined, undefined, two ? { who: name, stay: [date] } : {});
};
/** 在选日子翻到了哪个月：看的是十月的婚期，回来接着看的也是十月（N25f-5）。 */
/** big：大事记住是哪一件，看别的事、定了领证也不丢（14g-C：挑过十月的婚礼，回首页找不着了）。 */
export const setLastMonth = (m: string, big?: string) => { const x = readLast(); writeLast({ ...x, m, ...(big ? { b: { ...x.b, [big]: { m, d: nowClock().day } } } : {}) }); };
/** 翻过往后月份、一个月里看过的大事，最近看的在前：[哪件, 哪个月]。 */
export const bigLooks = (today: string): [string, string][] => Object.entries(readLast().b ?? {}).filter(([, v]) => v?.m >= today.slice(0, 7) && daysTo(today, v.d) <= 30).sort((a, z) => z[1].d.localeCompare(a[1].d)).map(([k, v]) => [k, v.m]);
export const lastMonth = (): string => readLast().m ?? '';
export const lastEvent = (): EventId | undefined => { const { e } = readLast(); return EVENT_LIST.find((v) => v.id === e)?.id; };
/** 理发改天这一句跟谁说（N18-P、L01-EE、r02-Q）：还没看过哪件事的，看过、定过理发的；只看别的事的不念叨。 */
export const caresHair = (): boolean => { const { e, n } = readLast(); return !e || e === 'titou' || !!n?.titou || !!readPicked().titou?.length; };
/** 一件事都没问过、「常看」也没自己留着理发的：理发改天只在周六说，不天天念（N13g-4）；头一天来的照说（L01）。 */
export const askedNone = (): boolean => (localStorage.getItem('huangli.shun.from') ?? '9') < nowClock().day && !readLast().e && !readPicked().titou?.length && !(localStorage.getItem('huangli.often') ?? '').includes('"titou"');
/** 他查过、定过、放进「常看」的那几件：点名说「开业另挑日子」的只说这几件（r03h-3：开网约车的，一个月听了十二回开业）。 */
export const askedOnes = (): ((x: EventId) => boolean) => { const { e, n, b } = readLast(), p = readPicked(), o = localStorage.getItem('huangli.often') ?? ''; return (x) => x === e || !!n?.[x] || !!b?.[x] || !!p[x]?.length || o.includes(`"${x}"`); };
/** 首页「接着看」说哪件（N02-6、N05-9）：看过的三天以内，一件最多出三天。 */
export function following(today: string): EventId | undefined {
  const { e, d, n } = readLast(), seen = n?.[e] ?? [];
  if (d && (e === 'titai' || e === 'manyue' || e === 'bairi') && daysTo(today, d) <= 14) return lastEvent(); // 宝宝的事过了那几天就没了，没定的多留些天（r23f-4）
  return (!d || daysTo(today, d) <= 3) && (seen.length < 3 || seen.includes(today)) ? lastEvent() : undefined;
}
export function markFollow(e: EventId, today: string): void {
  const x = readLast(), seen = x.n?.[e] ?? [];
  if (!seen.includes(today)) writeLast({ ...x, n: { ...x.n, [e]: [...seen, today] } });
}
/** 单选了办事地的事（给国内爸妈挑的搬家），那边的今天和这一页的今天差几天：纽约傍晚，国内已经是明天（1）；悉尼半夜，国内还是昨天（-1）。没单选的都是 0。 */
export const dayGap = (event: string | undefined, today: string): number => (event && eventWhere(event) && today === nowClock().day ? daysTo(nowClock(undefined, event).day, today) : 0);
/** 那边正好是昨天、今天、明天的，照这一页的昨天、今天、明天算；别的照原来的日子。 */
export const dayHere = (x: { event?: string; date: string }, today: string): string => { const g = dayGap(x.event, today), n = g ? daysTo(x.date, today) - g : 9; return Math.abs(n) <= 1 ? new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10) : x.date; };
/** 今天和往后的，近的在前。 */
export const upcoming = (p: Picked, today: string) => (Object.entries(p) as [EventId, string[]][]).flatMap(([e, ds]) => ds.map((d) => [e, d] as [EventId, string])).filter(([e, d]) => (today && dayGap(e, today) ? daysTo(d, today) >= dayGap(e, today) : d >= today)).sort((a, b) => a[1].localeCompare(b[1]));
export const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

/**
 * 别处定下的日子（第十轮复测 y3-N9、z9-N9、p17-N1、p18-N2、p19-13）：日课单定稿的几天、做七排期。
 * 一张单子一组（group），再存一次整组换掉，空的就是删掉；sang：丧事，今日页、提醒用语素净；hash：点了去哪一页。
 */
export interface KeptDate { name: string; date: string; sang?: boolean; hash?: string; /** 日课单上定的时辰，提醒里照写 */ hour?: string; /** 自家开店那张：哪家店开业（抬头写的店名） */ shop?: string; /** 每月这一号都记（发工资、还款） */ every?: true; /** 借出去的：谁、多少元，哪天借的、哪天还清的。只在「我的」里写，首页、锁屏不写（N32-21） */ who?: string; n?: number; /** 还过一部分的，原来借了多少 */ all?: number; from?: string; back?: string }
const KEPT = 'huangli.kept.v1';
export function readKept(): Record<string, KeptDate[]> {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEPT) ?? '{}');
    if (!x || typeof x !== 'object') return {};
    return Object.fromEntries(Object.entries(x).map(([g, v]) => [g, (Array.isArray(v) ? v : []).filter((k) => typeof k?.name === 'string' && k.name && /^\d{4}-\d{2}-\d{2}$/.test(String(k.date)))]));
  } catch { return {}; }
}
/** 存不了（无痕、满了）返回 false。 */
export function keepDates(group: string, list: KeptDate[]): boolean {
  const { [group]: _old, ...rest } = readKept();
  try {
    localStorage.setItem(KEPT, JSON.stringify(list.length ? { ...rest, [group]: list } : rest));
  } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 今天和往后定下的每一天（「就定这天」、加到日历、日课单、做七），近的在前；同名同一天只列一次。今日页倒数、提醒页、小组件同一份。 */
/** 日课单里存的是单子上的叫法（搬家入宅、嫁娶），倒数和「就定这天」同一个名字；开业写了店名的也同一个拼法（旺角店开业）。 */
const keptEvent = (n: string) => EVENT_LIST.find((v) => v.label === (n === '嫁娶' ? '婚嫁' : n));
/** 一张自家开店单子上几件事都是同一家店；老单子只有开业那条写着店名，读的时候补上。 */
const shopIn = (xs: KeptDate[], k: KeptDate): string | undefined => k.shop ?? (/^(签约交易|装修开工|安门|拜神入伙)$/.test(k.name) ? xs.find((x) => x.shop)?.shop : undefined);
const keptName = (n: string, shop?: string): string => { const e = keptEvent(n), base = e ? dayName(e.id, showLabel(e.label)) : n; return typeof shop !== 'string' || !shop || !asName(shop, '') ? base : e ? nameWith(e.id, base, shop) : n === '装修开工' ? nameWith('zhuangxiu', '装修', shop) /* 和选日子里定的同一个叫法 */ : n === '拜神入伙' ? `${shop}${n}` : base; };
/** 替自己开的店定过日子的，有哪几家。 */
export const shopNames = (): string[] => [...new Set(comingDates('').flatMap((x) => (x.guest ? [] : shopOf(x.name) || [])))];
/** 名字里写的是哪家店；「旺角签约」没带「店」字的，有了旺角开业也认得。 */
export const dianOf = (name: string): string => shopOf(name) || (shopNames().find((s) => name.startsWith(s)) ?? '');
/** 自己家的日课单上的叫法，挑钟点照「选日子」里哪件事（交房照约好的，不列）。 */
export const SHEET: Record<string, EventId> = { 订婚: 'dinghun', 纳采: 'dinghun', 安床: 'anchuang', 嫁娶: 'jiaqu', 签约: 'maifang', 签约交易: 'qiyue', 入宅: 'banjia', 拜神入伙: 'banjia', 竖造: 'xiuzao', 装修开工: 'zhuangxiu', 安门: 'anmen', 安灶: 'anzao', 开业开张: 'kaiye', 剃胎头: 'titai' };
export interface Coming { /** 自己家的日课单上定的，挑钟点照哪件事（homePlan sheetHour，盲审五 w29m-1） */ sheet?: EventId; every?: true; /** 自己在「＋记一个日子」里写的：能改，过了那天先问办了没有 */ mine?: true; /** 自己写的、没当成名字的原话（Info.r） */ raw?: string; /** 日课单里替客户定的（N39g-5）：备什么是客人家的事，不替师傅列 */ guest?: true; hour?: string; key: string; name: string; date: string; sang: boolean; hash: string; event?: EventId; /** 哪天定下的 */ set?: string; drop: () => void }
/** 日课单上还是旧日子的那条，名字后面加的几个字。 */
export const ON_SHEET = '（日课单上）';
export function comingDates(today: string): Coming[] {
  const info = infos();
  const own: Coming[] = upcoming(readPicked(), today).flatMap(([e, date]) => calledAll(e, date).map((name, i, xs) => {
    const label = EVENT_LIST.find((v) => v.id === e)!.label;
    const n = xs.length > 1 ? name : info[`${e}|${date}`]?.n, own = !!n && OWN[n] === e; // 以前记在「上任入职」「开业」下面的辞职、年后开工，照自己的叫法认
    return { key: `${e}|${date}${i ? `|${name}` : ''}`, name, date, sang: isSang(label), hash: own ? `#/pick?e=${e}&n=${encodeURIComponent(n)}` : `#/pick?e=${e}&m=${date.slice(0, 7)}&d=${date}${xs.length < 2 ? '' : e === 'jiaqu' ? `&lz=${name === '领证' ? 1 : 0}` : `&n=${encodeURIComponent(name)}`}`, event: own ? undefined : e, set: info[`${e}|${date}`]?.a, ...(info[`${e}|${date}`]?.r ? { raw: info[`${e}|${date}`]!.r } : {}), drop: () => void dropPicked(e, date, name) };
  }));
  const kept: Coming[] = Object.entries(readKept()).flatMap(([g, xs]) => xs.filter((k) => g !== QUIET && !sos(k.name) && !k.back /* 还清的不再倒数，「我的」里另列 */).map((k) => ({ k, shop: shopIn(xs, k), date: k.every ? monthly(k.date, today || nowClock().day) : k.date })).filter((x) => x.date >= today).map(({ k, shop, date }) => ({
    key: `${g}|${k.name}|${k.date}`, name: !k.shop && keptEvent(k.name)?.id === 'kaiye' ? plainOf(info[`kaiye|${date}`]?.n?.split(SEP)[0]) ?? keptName(k.name) /* 不拿同一天别家店的名字（盲审五 w53m-1） */ /* 单子没写抬头、选日子里写过店名的 */ : keptName(g.startsWith('pro:') && k.name === '百日' ? '百日宴' /* 以前的宝宝日课单叫「百日」，和正日子混（盲审 t13m） */ : k.name, shop), date, sang: !!k.sang, hash: !k.every && /^#\//.test(k.hash ?? '') ? k.hash! : `#/today?d=${date}`, ...(k.every ? { every: true as const } : {}), ...(g === 'next' && !k.hash /* App 替他记的都带着去处 */ ? { mine: true as const } : {}), ...(g.startsWith('pro:') && k.name.includes('：') ? { guest: true as const } : {}), ...(typeof k.hour === 'string' && k.hour ? { hour: k.hour } : {}), ...(g.startsWith('pro:') && SHEET[k.name] ? { sheet: SHEET[k.name] } : {}),
    drop: () => void keepDates(g, (readKept()[g] ?? []).filter((x) => x.name !== k.name || x.date !== k.date)),
  })));
  const all = [...own, ...kept].sort((a, b) => a.date.localeCompare(b.date));
  const one = (n: string) => (/^(过大礼|下聘|聘礼|彩礼|纳采)/.test(n) ? '过大礼' : /^(搬家|入宅)(入宅)?$/.test(n) ? '搬家' /* 日课单叫「入宅」（盲审 s30、s05） */ : /^(出殡|成服|入殓|斩草破土)/.exec(n)?.[0] /* 单子叫「出殡」，选日子叫「出殡（移柩）」（盲审七 y51m-5） */ ?? n); // 日课单叫「纳采」，是同一件（r11f-1）
  const atOf = (x: Coming) => info[x.key.split('|', 2).join('|')]?.at, word = (x: Coming) => one(atOf(x) !== undefined ? bare(x.name, atOf(x)) : x.name); // 日课单上不写是哪套房
  // 两张日课单同一天同一件事：各列各的，去掉只去那一张；选日子里定的那条跟着头一张（盲审五 w53m-1）
  const sheetOf = (x: Coming) => (x.key.startsWith('pro:') ? x.key.split('|')[0] : '');
  const same = (x: Coming) => { const ys = all.filter((y) => word(y) === word(x) && y.date === x.date), [one] = ys.map(sheetOf).filter(Boolean); return ys.filter((y) => (sheetOf(y) || one) === (sheetOf(x) || one)); };
  const again = (x: Coming) => { const s = sheetOf(x), one = all.find((y) => sheetOf(y) && word(y) === word(x) && y.date === x.date); return !!s && !!one && sheetOf(one) !== s; };
  // 同一天同一件事两处都定了：只列一次，删的时候两处一起删
  // 日课单定稿后又在选日子换了一天的：两天都在，单子上那天标明，免得两条「开业」分不清（盲审三 t07m-7）
  const onSheet = (x: Coming) => !x.event && !x.guest && x.key.startsWith('pro:') && own.some((y) => y.event && word(y) === word(x) && y.date !== x.date) && !own.some((y) => word(y) === word(x) && y.date === x.date);
  return all.filter((x) => same(x)[0] === x).map((x) => ({ ...x, ...(onSheet(x) ? { name: `${x.name}${ON_SHEET}` } : again(x) ? { name: `${x.name}（另一张单子）` } : {}), ...((h) => (h ? { hour: h } : {}))(same(x).find((y) => y.hour)?.hour), drop: () => same(x).forEach((y) => y.drop()) }));
}
/** 定好的考试、面试是哪几天：小六壬问过这类事的，过了那天才问准不准（domain/asks.ts askFrom）。 */
/** 记下的「哪天出成绩」。 */
export const resultDays = (): string[] => (readKept().next ?? []).filter((x) => /(成绩|结果)$/.test(x.name)).map((x) => x.date);
export const examDays = (): string[] => comingDates('').filter((x) => x.event === 'kaoshi').map((x) => x.date);
export function useTick(...evts: string[]): number {
  const [n, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((x) => x + 1);
    for (const e of [...evts, 'storage']) window.addEventListener(e, on);
    return () => { for (const e of [...evts, 'storage']) window.removeEventListener(e, on); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 事件名是写死的
  return n;
}
export function useComing(today: string): Coming[] {
  useTick(EVT);
  return comingDates(today);
}
export function usePicked(): Picked {
  useTick(EVT);
  return readPicked();
}

/** 做生意的：定过开业、年后开工的；尾牙只跟这些人（和开了「初二、十六做牙」的）说。 */
export const biz = () => comingDates('').some((x) => x.event === 'kaiye' || /^(年后开工|放假收工)$/.test(x.name));

/** 日子由不得自己挑的：等级变了也不叫人换。 */
export const HELD = new Set<EventId>(['qiuyi', 'qiusi', 'kaoshi', 'shangren' /* 公司定的（盲审六 x55f-Z4） */]);
/** 自己定的那天算凶时照实说一句（日子改不了的几件不说，D-0039、D-0042）；哪一页都是这一句。 */
export const badSay = (tier: string) => `这天算${tier}`; // 不写「对你家算凶」：多半谁办都是凶，读着像冲着他来的（盲审六 x02m-3）
/** 算凶的那天后面跟着钟点：先说能改就换，钟点是给改不了的（App 实拍 209-7）。 */
export const badHour = (bad = '', hour = '') => (bad && hour ? `${bad}，能改就换一天；改不了的，${hour}` : bad || hour);
/** 出殡、安葬定在这天以后的，人还没下葬：头七那几句不提去坟上（盲审七 y51m-6）。 */
export const graveless = (date: string) => {
  const yet = comingDates(date).some((x) => !x.guest && x.date > date && (x.event === 'anzang' || x.event === 'chubin' || /^(安葬|出殡)/.test(x.name)));
  return (say: string) => (yet ? say.replace('，也有去坟上看看的', '').replace('上香、上坟挑', '上香挑').replace(/；上坟避开这段.*$/, '') : say);
};
/** 照习俗定的日子（清明上坟、除夕祭祖、做七、忌日）：定了以后哪儿都不说「这天算凶、换一天」，和定日页「照习俗扫墓就好」一个说法（盲审七 y18m-1）；迁坟动棺的照旧看。 */
export const folkPick = (x: Pick<Coming, 'event' | 'name' | 'date'>) => !!x.event && ((/^(jisi|saomu)$/.test(x.event) && (/忌日/.test(x.name) || ZUOQI_LABELS.some((z) => x.name.endsWith(z)))) || (!/迁|起骨|拾骨|改葬/.test(x.name.replace('修坟改葬', '') /* 这是没改过名字时的叫法 */) && folkOn(x.event, x.date)));
/** 日子还改得了、该照实说的：出远门、丧事、看病、考试、领证、照习俗定的不说。 */
export const canBad = (x: Pick<Coming, 'event' | 'name' | 'date'> & { sang?: boolean }) => !!x.event && !folkPick(x) && x.event !== 'chuxing' && !x.sang && !HELD.has(x.event) && !x.name.includes('领证');
/** 日课单定稿以后，这件事在选日子里换过日子：单子上还是旧的那天（盲审七 y03m-4）。 */
export const sheetOld = (event: EventId, name: string, today: string): Coming | undefined => (name === '领证' ? undefined : comingDates(today).find((x) => x.sheet === event && x.name.endsWith(ON_SHEET) && (event !== 'dinghun' || isOwnOne(name) === isOwnOne(x.name.replace(ON_SHEET, '')))));
/** 还没办的：今天和往后的，去掉已经点了「办完了」的。倒数、提醒、小组件、「我的」都从这里取。 */
export const openDates = (today: string): Coming[] => comingDates(today).filter((x) => !answerOf(x));
