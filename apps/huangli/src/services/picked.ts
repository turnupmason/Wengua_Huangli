/** 定好的日子（「就定这天」）：一件事可以定几天（考两天、去程回程，D-0039），只存在这台设备；今日页照着倒数。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { OWN } from '../domain/after';
import { springSkip } from '../domain/nearBest';
import { dayOf } from '../domain/familyDays';
import { zhiRange } from '../domain/hourSay';
import { dayName, nameWith } from '../domain/countdown';
import { dayReason, softMonth } from '../domain/decisive';
import { isSang, plainXz, xzOwners } from '../domain/plain';
import { say } from '../domain/say';
import { toldOf, type Told } from '../domain/told';
import { fetchOften, fetchTeaser, fetchWhy } from './api';
import { holidayDefault } from './holidayRegion';
import { gzFor, loadStore, meBirth, type Jia, type JiaStore } from './jia';
import { pickDefaults } from './pickArgs';

const KEY = 'huangli.picked.v1';
/** 每一天另记的（键「事|日期」）：n 用户看到的叫法（领证）；t 定的时候的等级、s 那时按谁算的、j 那时用的哪一套「我家」，改了资料拿来对；a 哪天定下的（当天不发「还有 7 天」）。 */
const INFO = 'huangli.picked.info.v1';
const EVT = 'huangli:picked';
/** 每件事定了哪几天，早的在前。 */
export type Picked = Partial<Record<EventId, string[]>>;
interface Info { /** 换过日子：手机日历里还留着的旧那天 */ o?: string; /** 放进过手机日历 */ c?: 1; /** 那条换过一回 */ w?: 1; /** 那条里写的钟点（没有钟点是空串），后来算的不一样好叫人换掉（r36-A） */ h?: string; /** 等级变好的那句哪天看过，第二天起不再说（N21-6） */ v?: string; /** 对方发来的那条链接（签过名的一串，只有生肖）：等级、钟点照他那边的说 */ g?: string; n?: string; t?: string; s?: string; j?: string; a?: string }

const readJson = (key: string): Record<string, unknown> => {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  } catch { return {}; }
};
const infos = () => readJson(INFO) as Record<string, Info>;
/** 以前一件事存一个日期（字符串），照读。 */
export function readPicked(): Picked {
  return Object.fromEntries(Object.entries(readJson(KEY)).filter(([e]) => EVENT_LIST.some((v) => v.id === e))
    .map(([e, v]) => [e, [...new Set((Array.isArray(v) ? v : [v]).map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))))].sort()]).filter(([, ds]) => ds.length));
}
function save(event: EventId, dates: string[], name?: string): boolean {
  const { [event]: old = [], ...rest } = readPicked();
  const all: Picked = { ...rest, ...(dates.length ? { [event]: dates } : {}) };
  const info = Object.fromEntries(Object.entries(infos()).filter(([k]) => { const [e, d] = k.split('|'); return all[e as EventId]?.includes(d); }));
  // 换了一天，旧的那天放进过手机日历：记在新的这天上，说到删了为止（r12-N1）
  const left = old.find((d) => !dates.includes(d) && infos()[`${event}|${d}`]?.c) ?? old.map((d) => infos()[`${event}|${d}`]?.o).find((x) => x && !dates.includes(x));
  for (const d of dates) if (!old.includes(d)) info[`${event}|${d}`] = { ...(name ? { n: name } : {}), a: nowClock().day, ...(left ? { o: left } : {}) };
  const was = localStorage.getItem(KEY);
  try {
    // 只有一天的仍存成一个日期，旧版也读得懂
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries((Object.entries(all) as [EventId, string[]][]).map(([e, ds]) => [e, ds.length > 1 ? ds : ds[0]]))));
    localStorage.setItem(INFO, JSON.stringify(info));
  } catch {
    try { if (was === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, was); } catch { /* 原来就存得下的 */ }
    return false; // 说没存下，就真的一样没动
  }
  window.dispatchEvent(new Event(EVT));
  // 定下时就记住等级，以后改了「我家」好对；断网记不下的，下次打开今日页再记
  if (dates.length) void pickChanges().catch(() => {});
  return true;
}
/** 放进过手机日历的（或就是从日历点回来的）那一天：不再给「放进手机日历」（r02-M）。没定下的不记。 */
export const inCal = (e: EventId, d: string): boolean => !!infos()[`${e}|${d}`]?.c;
/** 对方发来、点了「就定这天」的：他那边的等级、钟点，往后两台手机一个说法（r12h-1）。 */
export const toldAt = (e: EventId, d: string): Told | null => toldOf(infos()[`${e}|${d}`]?.g ?? '');
export function markTold(e: EventId, d: string, g: string): void {
  const all = infos(), k = `${e}|${d}`;
  if (readPicked()[e]?.includes(d)) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], g } })); window.dispatchEvent(new Event(EVT)); } catch { /* 记不下：照自己这边算 */ }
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
export const addPicked = (event: EventId, date: string, name?: string, out: string[] = []): boolean => save(event, [...new Set([...(readPicked()[event] ?? []).filter((d) => !out.includes(d)), date])].sort(), name ?? out.map((d) => infos()[`${event}|${d}`]?.n).find(Boolean));
/** 改这一天的叫法（homeLine.ts renameDay 用），日子和等级不动。手机日历里那条还是旧名字：算没放过，好再放一次换掉。 */
export function namePicked(e: EventId, d: string, name: string): boolean {
  const all = infos(), k = `${e}|${d}`;
  try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], n: name, c: undefined, h: undefined, w: undefined } })); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 定好的这一天叫什么：他写的（旺角店开业、高数考试），没写就是这件事平常的叫法。首页、我的、提醒、手机日历、单子都读这一个。没写、自家开店的日课单上有店名的，照单子叫（34h-1）。 */
export const calledAs = (e: EventId, d: string): string => infos()[`${e}|${d}`]?.n ?? ((k) => k && keptName(k.name, k.shop))(e === 'kaiye' ? Object.values(readKept()).flat().find((x) => x.shop && x.date === d) : undefined) ?? dayName(e, showLabel(EVENT_LIST.find((x) => x.id === e)!.label));
/** 去掉其中一天。 */
export const dropPicked = (event: EventId, date: string): boolean => save(event, (readPicked()[event] ?? []).filter((d) => d !== date));
/** 上次在选日子看的那件事（第十轮 p39-1：回来接着看），今日页给一个入口；只存这台设备。 */
const LAST = 'huangli.last.v1';
/** 上次点的那件：d 哪天点的，n 每件「接着看」在首页出过哪几天。以前只存名字的，照样认。 */
interface Last { e: string; d?: string; /** 最后翻到哪个月 */ m?: string; n?: Record<string, string[]>; /** 婚礼、搬家这类翻到过往后哪个月，各记各的（领证和婚礼分开）：m 哪个月，d 哪天看的 */ b?: Record<string, { m: string; d: string }> }
const readLast = (): Last => { try { const s = localStorage.getItem(LAST) ?? ''; const x: unknown = s.startsWith('{') ? JSON.parse(s) : { e: s }; return x && typeof (x as Last).e === 'string' ? (x as Last) : { e: '' }; } catch { return { e: '' }; } };
const writeLast = (x: Last) => { try { localStorage.setItem(LAST, JSON.stringify(x)); } catch { /* 存不了就不记 */ } };
export const setLastEvent = (e: EventId) => { const x = readLast(); writeLast({ ...x, e, d: nowClock().day, ...(x.e === e ? {} : { m: undefined }), ...(x.b?.[e] ? { b: { ...x.b, [e]: { ...x.b[e], d: nowClock().day } } } : {}) }); };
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
/** 今天和往后的，近的在前。 */
export const upcoming = (p: Picked, today: string) => (Object.entries(p) as [EventId, string[]][]).flatMap(([e, ds]) => ds.map((d) => [e, d] as [EventId, string])).filter(([, d]) => d >= today).sort((a, b) => a[1].localeCompare(b[1]));
export const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

/**
 * 别处定下的日子（第十轮复测 y3-N9、z9-N9、p17-N1、p18-N2、p19-13）：日课单定稿的几天、做七排期。
 * 一张单子一组（group），再存一次整组换掉，空的就是删掉；sang：丧事，今日页、提醒用语素净；hash：点了去哪一页。
 */
export interface KeptDate { name: string; date: string; sang?: boolean; hash?: string; /** 日课单上定的时辰，提醒里照写 */ hour?: string; /** 自家开店那张：哪家店开业（抬头写的店名） */ shop?: string; /** 每月这一号都记（发工资、还款） */ every?: true; /** 借出去的：谁、多少元。只在「我的」里写，首页、锁屏不写（N32-21） */ who?: string; n?: number }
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
const keptName = (n: string, shop?: string): string => { const e = keptEvent(n), base = e ? dayName(e.id, showLabel(e.label)) : n; return e && typeof shop === 'string' && shop ? nameWith(e.id, base, shop) : base; };
/** 每月都记的，today 起头一回是哪天；那个月没有这一号的取月底。 */
export function monthly(date: string, today: string): string {
  const [y, m, d] = date.split('-').map(Number);
  for (let i = 0; ; i++) {
    const x = new Date(Date.UTC(y, m - 1 + i, Math.min(d, new Date(Date.UTC(y, m + i, 0)).getUTCDate()))).toISOString().slice(0, 10);
    if (x >= today) return x;
  }
}
export interface Coming { every?: true; /** 日课单里替客户定的（N39g-5）：备什么是客人家的事，不替师傅列 */ guest?: true; hour?: string; key: string; name: string; date: string; sang: boolean; hash: string; event?: EventId; /** 哪天定下的 */ set?: string; drop: () => void }
export function comingDates(today: string): Coming[] {
  const info = infos();
  const own: Coming[] = upcoming(readPicked(), today).map(([e, date]) => {
    const label = EVENT_LIST.find((v) => v.id === e)!.label;
    const n = info[`${e}|${date}`]?.n, own = !!n && OWN[n] === e; // 以前记在「上任入职」「开业」下面的辞职、年后开工，照自己的叫法认
    return { key: `${e}|${date}`, name: calledAs(e, date), date, sang: isSang(label), hash: own ? `#/pick?e=${e}&n=${encodeURIComponent(n)}` : `#/pick?e=${e}&m=${date.slice(0, 7)}&d=${date}`, event: own ? undefined : e, set: info[`${e}|${date}`]?.a, drop: () => void dropPicked(e, date) };
  });
  const kept: Coming[] = Object.entries(readKept()).flatMap(([g, xs]) => xs.map((k) => ({ k, date: k.every ? monthly(k.date, today || nowClock().day) : k.date })).filter((x) => x.date >= today).map(({ k, date }) => ({
    key: `${g}|${k.name}|${k.date}`, name: !k.shop && keptEvent(k.name)?.id === 'kaiye' ? calledAs('kaiye', date) /* 单子没写抬头、选日子里写过店名的 */ : keptName(k.name, k.shop), date, sang: !!k.sang, hash: !k.every && /^#\//.test(k.hash ?? '') ? k.hash! : `#/today?d=${date}`, ...(k.every ? { every: true as const } : {}), ...(g.startsWith('pro:') && k.name.includes('：') ? { guest: true as const } : {}), ...(typeof k.hour === 'string' && k.hour ? { hour: k.hour } : {}),
    drop: () => void keepDates(g, (readKept()[g] ?? []).filter((x) => x.name !== k.name || x.date !== k.date)),
  })));
  const all = [...own, ...kept].sort((a, b) => a.date.localeCompare(b.date));
  const one = (n: string) => (/^(过大礼|下聘|聘礼|彩礼|纳采)/.test(n) ? '过大礼' : n); // 日课单叫「纳采」，是同一件（r11f-1）
  const same = (x: Coming) => all.filter((y) => one(y.name) === one(x.name) && y.date === x.date);
  // 同一天同一件事两处都定了：只列一次，删的时候两处一起删
  return all.filter((x) => same(x)[0] === x).map((x) => ({ ...x, drop: () => same(x).forEach((y) => y.drop()) }));
}
/** 定好的考试、面试是哪几天：小六壬问过这类事的，过了那天才问准不准（domain/asks.ts askFrom）。 */
/** 记下的「哪天出成绩」。 */
export const resultDays = (): string[] => (readKept().next ?? []).filter((x) => /(成绩|结果)$/.test(x.name)).map((x) => x.date);
export const examDays = (): string[] => comingDates('').filter((x) => x.event === 'kaoshi').map((x) => x.date);
function useTick(...evts: string[]): number {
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

const jiaNow = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };
/** 「11–13 点每天都冲属鼠的，」：是哪一段不能用，说出来（r36-C：点「看看原因」没有原因）。 */
const chongHour = (gz?: string) => { const z = gz?.[1], i = z ? '子丑寅卯辰巳午未申酉戌亥'.indexOf(z) : -1; return i < 0 ? '' : `${zhiRange('子丑寅卯辰巳午未申酉戌亥'[(i + 6) % 12])}每天都冲属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[i]}的，`; };
const softSay = (t: string) => softMonth(say(t)).replace(/。$/, '').replace('这件事一般办的时段里没有能用的时辰', '白天没有能用的时辰');
/**
 * 这件事这天为什么是这个等级，一句白话，免费也给（D-0039：坏消息的原因不收费）；没有特别原因给空。jia 不给就用现在这一套「我家」。
 * 取的是 POST /api/almanac/often 带 why 的那一条，和今日页、选日子同一个判定。
 */
export async function whyOf(event: EventId, date: string, jia: Jia = jiaNow()): Promise<string> {
  const { couple, zhu } = pickDefaults(event, jia, nowClock().day);
  if (event === 'jiaqu' && !couple) return '';
  const j = await fetchWhy(date, { e: event, couple, zhu });
  return j ? softSay(dayReason(j, { single: jia.single, owners: xzOwners(zhu, jia.single) })) : '';
}

/** 定好的日子里等级变了的一天。say：「搬家 1月23日：按家里人重算，从上吉变成平。」；why：原因一句（可能为空）；hash 看这天，swap 去换一天。 */
export interface PickChange { event: EventId; date: string; name: string; from: string; to: string; worse: boolean; say: string; why: string; hash: string; swap: string }
const TIER = ['上吉', '次吉', '平', '凶', '大凶'];
/** 自己挑得动日子的几件，才说「有更早的」。 */
const EARLIER = new Set<EventId>(['jiaqu', 'dinghun', 'banjia', 'kaiye', 'zhuangxiu', 'anchuang', 'qiyue']);
const md = (d: string) => dayOf(d, nowClock().day);
/**
 * 定好的日子（给 list，或自己读）按现在的「我家」重算，哪几天和定的时候不一样（D-0039）。头一次见到的一天只记下等级，不算变。
 * 不替人改日子；看过了点「知道了」用 keepChange 记成新的。
 */
export async function pickChanges(list: Pick<Coming, 'event' | 'date' | 'name'>[] = comingDates(nowClock().day), store: JiaStore = loadStore()): Promise<PickChange[]> {
  const today = nowClock().day;
  const out: PickChange[] = [];
  const seen: Record<string, Info> = {};
  await Promise.all(list.map(async ({ event, date, name }) => {
    if (!event || date < today) return;
    const told = toldAt(event, date), info = infos()[`${event}|${date}`], was = told ? { ...info, t: told.tier } : info;
    // 给爸妈家定的日子，切回「我家」看时仍按爸妈家对
    const jia = store.sets.find((x) => was?.j && x.name === was.j) ?? store.sets[store.cur] ?? {}, alone = jia.single && !jia.kids?.length;
    const { couple, zhu } = pickDefaults(event, jia, today);
    if (event === 'jiaqu' && !couple) return; // 没选新人生肖的没有等级
    // 照对方链接定下、这台手机上又没有两人（家里人）生日的：等级就是他那边那一等，不拿粗看的去比
    if (told && !(couple ? couple.brideGz && couple.groomGz : zhu?.gz || zhu?.nv)) return;
    const to = (await fetchOften(date, 1, [{ e: event, couple, zhu }])).days[0]?.tiers[0]?.tier;
    if (!to) return;
    const s = JSON.stringify([couple, zhu?.gz, zhu?.nv, zhu?.shan, zhu?.wang, zhu?.fen]);
    // 填了生日以后，前面冒出一样好、更好的一天，照实告诉他（p13-L1：定了 5月24日，存完生日 3月4日也行，没人说）
    if (was?.t && was.s && was.s !== s && !(was.v && was.v < today) && EARLIER.has(event) && daysTo(date, today) > 30) {
      const y = (await fetchTeaser(today.slice(0, 7), event, today, couple, zhu, false, undefined, 'year', name === '领证' ? holidayDefault() || 'x' : undefined /* 春节放假的上班日也不算（p13c-1） */, undefined, springSkip('', today, 184)).catch(() => null))?.year, near = y?.lead ?? y?.near; // 和翻到那个月时卡上头一行同一天（r12d-2）
      if (near && daysTo(date, near.date) > 30 /* 早一个月以上才值得说；同一个月里的，点「换一天」就荐 */ && TIER.indexOf(near.tier) <= TIER.indexOf(to)) return void out.push({ event, date, name, from: was.t, to, worse: false, why: '', say: `${TIER.indexOf(to) > TIER.indexOf(was.t) ? `${name} ${md(date)}从${was.t}变成${to}，照用也行。` : '' /* 降了先说降了（r12-2） */}按${alone ? '你的' : '家里人的'}出生年算，${md(near.date)}也是${near.tier}，比定的${md(date)}早 ${daysTo(date, near.date)} 天。不想换的，照原来的办。`, hash: `#/pick?e=${event}&m=${near.date.slice(0, 7)}&d=${near.date}&look=1`, swap: '' });
    }
    if (!was?.t || was.t === to) return void (seen[`${event}|${date}`] = { t: to, s, ...(jia.name ? { j: jia.name } : {}) });
    const worse = TIER.indexOf(to) > TIER.indexOf(was.t);
    if (!worse && was.v && was.v < today) return void (seen[`${event}|${date}`] = { t: to, s, v: undefined });
    // 先说是不是和家里人不合；取不到原因（断网）照样说变了
    const why = await fetchWhy(date, { e: event, couple, zhu }).then((j) => {
      const xz = j?.zonghe?.xz;
      const x = worse ? xz?.veto[0] ?? xz?.minor[0] : xz?.good[0];
      const owners = xzOwners(zhu, jia.single);
      return !x && worse && j?.zonghe?.why.some((w) => w.includes('没有能用的时辰')) && was.s !== s ? `${chongHour(alone ? gzFor(jia, meBirth(jia)) : undefined)}避开和${alone ? '你' : '家里人'}不合的时辰以后，白天没有能用的了` : x ? ((t) => (event === 'jiaqu' && /女方|男方/.test(x) && !/新[娘郎]|你|妻|丈夫/.test(t) ? `按${/女方/.test(x) ? '新娘' : '新郎'}的出生年推，${t}` /* 问的就是谁的生日（r12-N3） */ : t))(softSay(plainXz(x, jia.single, xz!.cls === '葬事', owners))) : worse && j ? softSay(dayReason(j, { single: jia.single, owners })) : '';
    }).catch(() => '');
    out.push({ event, date, name, from: was.t, to, worse, why, say: `${name} ${md(date)}：${was.s === s ? '重新算过' : alone ? '按你的生日重算' : '按家里人重算'}，从${was.t}变成${to}。`, hash: `#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}&why=1`, swap: `#/pick?e=${event}&m=${date.slice(0, 7)}&huan=${date}` });
  }));
  if (Object.keys(seen).length) {
    const all = infos();
    const picked = readPicked();
    for (const [k, v] of Object.entries(seen)) { const [e, d] = k.split('|'); if (picked[e as EventId]?.includes(d)) all[k] = { ...all[k], ...v }; }
    try { localStorage.setItem(INFO, JSON.stringify(all)); } catch { /* 存不了：下次再记 */ }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
/** 定好的日子按现在的「我家」是凶、大凶的（N32-2）：提醒不说「顺顺利利」；ask：刚变成的、还没点「知道了」，提醒里问一句换不换，swap 去换。 */
export async function badPicks(list: Pick<Coming, 'event' | 'date' | 'name'>[]): Promise<Map<string, { ask?: string }>> {
  const out = new Map<string, { ask?: string }>();
  const own = list.filter((x) => x.event && !/^(qiuyi|qiusi|kaoshi)$/.test(x.event) /* 日子由不得自己挑的 */ && !x.name.includes('领证'));
  for (const x of await pickChanges(own).catch((): PickChange[] => [])) if (x.worse && /凶/.test(x.to)) out.set(`${x.event}|${x.date}`, { ask: x.swap });
  const all = infos();
  for (const x of own) { const k = `${x.event}|${x.date}`; if (!out.has(k) && /凶/.test(all[k]?.t ?? '')) out.set(k, {}); }
  return out;
}
/** 变好的那句摆出来过，记一下哪天；不叫页面重算，当天照留着。 */
export function sawChange({ event, date }: PickChange) {
  const all = infos(), k = `${event}|${date}`;
  if (all[k] && !all[k].v) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], v: nowClock().day } })); } catch { /* 记不下，下次再说一回 */ }
}
/** 「知道了」：以后拿现在的等级对，这一条不再提。 */
export function keepChange({ event, date }: PickChange) {
  const all = infos();
  const k = `${event}|${date}`;
  const { n, j, c, h, o, g } = all[k] ?? {}; // h 是日历里那条写的钟点：没换掉以前一直要说（r36c-1）
  try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...(n ? { n } : {}), ...(j ? { j } : {}), ...(c ? { c } : {}), ...(h !== undefined ? { h } : {}), ...(o ? { o } : {}), ...(g ? { g } : {}) } })); } catch { return; }
  window.dispatchEvent(new Event(EVT));
}
/** 页面用：定了日子、改了「我家」、换了时区都自己重算。 */
export function usePickChanges(): PickChange[] {
  const [xs, set] = useState<PickChange[]>([]);
  const n = useTick(EVT, 'huangli:jia');
  useEffect(() => {
    let live = true;
    pickChanges().then((v) => { if (live) set(v); }, () => {});
    return () => { live = false; };
  }, [n]);
  return xs;
}
/** 做生意的：定过开业、年后开工的；尾牙只跟这些人（和开了「初二、十六做牙」的）说。 */
export const biz = () => comingDates('').some((x) => x.event === 'kaiye' || /^(年后开工|放假收工)$/.test(x.name));
