/**
 * 家里的日子、下一件、应景：算成首页那一行、手机提醒、日历文件要的样子。带历法库，只按需加载。全部在本机算，免费。
 */
import { ASK_DAYS, asks, askSay, chainOf } from '../domain/after';
import { nowClock, type EventId } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { leftSay } from '../domain/countdown';
import { NO_HOUR } from '../domain/decisive';
import type { DigestDay } from '../domain/digest';
import { careOf, gap, lunarMd, mdOf, occurrences, plus, tellOn, weekendBefore, weekOf, zuoqiAhead, type FamilyDay } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { IcsDay } from '../domain/ics';
import { prepOf, stepsOf } from '../domain/nextThing';
import type { HomeDay, Notice, PickedDay, Rank, RemindSet } from '../domain/remind';
import { seasons, seasonSay } from '../domain/season';
import { zuoqi } from '../domain/zuoqi';
import { apiBase, fetchHour, tzName } from './api';
import { digest } from './digest';
import { FAMILY_HASH, elderly, readFamily, zhiOf } from './family';
import { answerOf, heldDates, openDates, ticked, type Soon } from './homeLine';
import { familyGz, jiaDue, kidDays, loadStore, type Jia } from './jia';
import { pickDefaults } from './pickArgs';
import { comingDates, type Coming } from './picked';
import { familyBirths } from './remind';

const jiaNow = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

/** 「我家」里填了生日的人也算一个生日，不用再记一遍；mine：来自「我家」，在那边改；who：是哪一位（改过公历、农历用），长辈只填农历月日，没有。 */
export interface HomeEntry extends FamilyDay { mine?: boolean; who?: 'bd' | 'nvBd' | number }
export function familyAll(today: string, j: Jia = jiaNow()): HomeEntry[] {
  const own = readFamily();
  const jia = familyBirths(j).flatMap(([name, b, who], i): HomeEntry[] => {
    const l = /^农历(\d+)-(\d+)$/.exec(b);
    if (!l && !(/^\d{4}-\d{2}-\d{2}$/.test(b) && b <= today)) return [];
    const bd = typeof who === 'number' ? j.kids?.[who]?.bd : who && j[who];
    const solar = !l && (bd ? bd === '公历' : !elderly(name));
    return [{ id: `jia${i}`, kind: 'birth', name, ...(l ? { m: Number(l[1]), d: Number(l[2]) } : { ...(solar ? { m: Number(b.slice(5, 7)), d: Number(b.slice(8)), solar } : lunarMd(b)), from: b }), mine: true, ...(l ? {} : { who }) }];
  });
  return [...own, ...jia.filter((x) => !own.some((y) => y.kind === 'birth' && y.name === x.name))];
}
/** 每个日子往后最近的一次（过世还不到百日的，另加做七、百日），近的在前。 */
export function homeDays(list: FamilyDay[], today: string): HomeDay[] {
  return list.flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today)].map((o): HomeDay => {
    const early = x.kind === 'birth' && o.date > today ? weekendBefore(o.date, today, zhiOf(x)) : undefined;
    return { title: o.title, date: o.date, tell: tellOn(o.date, early), ...(o.lunar ? { lunar: o.lunar } : {}), ...(o.note ? { note: o.note } : {}), ...(early ? { early: early.say } : {}), ...(x.kind === 'ji' ? { sang: true } : {}), ...(x.kind === 'birth' ? { birth: true } : {}) };
  })).sort((a, b) => a.date.localeCompare(b.date));
}
const KID: Record<string, string> = { 满月: '老习俗：满月剃胎头、请满月酒，日子可以另挑', 百日: '拍张百日照，和家里人吃顿饭', 周岁: '老习俗抓周：摆上书、笔、算盘，看孩子先抓哪样' };
/** 公历生日和周岁是同一天，只说周岁。 */
export const isZhousui = (kids: HomeDay[], x: { date: string; title: string }) => kids.some((k) => k.date === x.date && k.title.slice(0, -2) === x.title.replace(/的(农历)?生日$/, ''));
/** 家里往后的每个日子：上面那些，加宝宝的满月、百日、周岁（30 天验收 L05-3：满月那天早上说「宜出行」）。hours：那天的好钟点。 */
export function homeAll(today: string, j: Jia = jiaNow(), hours: Record<string, string | undefined> = {}): HomeDay[] {
  const kids = kidDays(j, today).map((k): HomeDay => ({ title: k.name, date: k.date, tell: plus(k.date, -3), kid: KID[k.name.slice(-2)] }));
  return [...kids, ...homeDays(familyAll(today, j), today).filter((h) => !isZhousui(kids, h))]
    .map((h) => ({ ...h, care: careOf(h, hours[h.date]), chong: chongSay(h.date, today, false, true) })).sort((a, b) => a.date.localeCompare(b.date));
}

/** 过世那天：做七排期里填过的，或家里的日子里最近的一位。 */
export function deathDay(): string | undefined {
  let d: unknown;
  try { d = JSON.parse(localStorage.getItem('huangli.zuoqi') ?? 'null'); } catch { /* 坏了当没填 */ }
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return readFamily().flatMap((x) => (x.kind === 'ji' && x.from ? [x.from] : [])).sort().pop();
}
/** 丧事办完，下一个要记的日子。 */
export function nextSang(today: string): { name: string; date: string } | undefined {
  const d = deathDay();
  const x = d ? zuoqi(d).find((v) => v.date >= today) : undefined;
  return x && { name: x.label, date: x.date };
}
export const nextSangSay = (today: string) => { const x = nextSang(today); return x ? `下一个要记的是${x.name}，${mdOf(x.date)}（${weekOf(x.date)}）` : ''; };

/** 定好的日子后面跟着的、算得出哪天的几件里要提醒的：回门、车险。周年由家里的日子记，做七、宝宝另有。 */
function follows(x: Coming): { name: string; date: string; lead: number; note: string }[] {
  const c = chainOf(x.name);
  if (c === 'wed') return stepsOf(c, x.date, x.date).filter((s) => s.name === '回门').map((s) => ({ name: s.name, date: s.date!, lead: 1, note: s.note! }));
  if (c === 'car') return stepsOf(c, x.date, x.date).filter((s) => s.name === '车险续保').map((s) => ({ name: s.name, date: s.date!, lead: 14, note: '多是一年一续，看一眼保单上写的是哪天到期。' }));
  return [];
}
const past = (today: string, n: number) => comingDates(plus(today, -n));
const BAG = '待产包、证件先放在一起，要带什么问一下建档的医院。';
/** 上首页那一行的：家里的日子提前 7 天（最晚从该说的那天起），应景的提前 3 天，回门提前 3 天，车险、预产期提前 14 天。 */
export async function soonDays(today: string): Promise<Soon[]> {
  const days = await digest().catch((): DigestDay[] => []);
  // 宝宝满月、百日撕页里已经说了，这里不重说（homeLine.ts lineItems）
  const hours = await dayHours(homeDays(familyAll(today), today).filter((h) => h.sang && gap(h.date, today) <= 40).map((h) => h.date));
  const home = homeAll(today, jiaNow(), hours).filter((h) => !h.kid && gap(h.date, today) <= 40).map((h): Soon => ({
    name: h.title, date: h.date, show: [h.tell, plus(h.date, -7)].sort()[0], is: true, hash: `${FAMILY_HASH}?d=${h.date}`, ...(h.sang ? { sang: true } : {}),
    note: [[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，'), h.early, ...(h.care ?? []), h.chong].filter(Boolean).join('。'),
  }));
  const fest = seasons(today).filter((s) => gap(s.date, today) <= 40).map((s): Soon => ({ name: s.name, date: s.date, show: plus(s.date, -3), is: true, hash: `#/today?d=${s.date}`, note: seasonSay(s, today, days.find((x) => x.d === s.date)?.h).what }));
  const next = past(today, 366).flatMap(follows).filter((x) => x.date >= today).map((x): Soon => ({ name: x.name, date: x.date, show: plus(x.date, -Math.max(3, x.lead)), is: true, hash: `#/today?d=${x.date}`, note: x.note }));
  const due = jiaDue(jiaNow(), today);
  const baby = due ? [{ name: '预产期', date: due, show: plus(due, -14), is: true, hash: FAMILY_HASH, note: BAG, due: true }] : [];
  return [...home, ...fest, ...next, ...baby];
}

const ANIMAL = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
/** 这几天的好钟点「9–11 点」（和每天一句同一处算）：手机里有的先用，远的问服务器，一次最多 16 天；断网就没有，日子照说。 */
export async function dayHours(dates: string[]): Promise<Record<string, string | undefined>> {
  const near = Object.fromEntries((await digest().catch((): DigestDay[] => [])).map((d) => [d.d, d.h]));
  const far = [...new Set(dates)].filter((d) => !(d in near)).sort().slice(0, 16);
  const tzn = tzName(nowClock().day);
  const more = far.length ? await fetch(`${apiBase()}/api/almanac/digest?on=${far.join(',')}${tzn ? `&tzn=${encodeURIComponent(tzn)}` : ''}`).then(async (r) => (r.ok ? ((await r.json()) as { hours: Record<string, string> }).hours : {})).catch(() => ({})) : {};
  return { ...near, ...more };
}
/** 这天冲到家里谁，一句；没有给空。填了生日、出生年的都看。home：家里的日子（生日、忌日），不是办事。 */
export function chongSay(date: string, today: string, sang = false, home = false): string {
  const zhi = CHONG(dayGz(date)[1]);
  const ppl = [...familyGz(jiaNow(), today).map(([n, gz]): [string, string] => [n, gz[1]]), ...readFamily().map((x): [string, string] => [x.name, zhiOf(x)])];
  const names = [...new Set(ppl.filter(([, z]) => z === zhi).map(([n]) => n))];
  if (!names.length) return '';
  const others = names.filter((n) => n !== '你');
  const who = `属${ANIMAL['子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi)]}的${names.join('、')}`;
  if (home) return `这天冲${who}，平常过日子照常`;
  return others.length ? `这天冲${who}，${sang ? '入殓、下葬时回避一下' : '老习俗办事那会儿先避一避'}` : `这天冲${who}，不用赶，稳着来`;
}
/** 这件事最好的一段钟点，一句（免费只给这一段）；领证、宴席、考试、看病不挑钟点。断网用上次取到的。 */
const HOUR = 'huangli.hour.v1';
export async function hourSay(x: { event?: EventId; name: string; date: string }): Promise<string> {
  if (!x.event || NO_HOUR.has(x.event) || x.name === '领证') return '';
  const { couple, zhu } = pickDefaults(x.event, jiaNow(), nowClock().day);
  if (x.event === 'jiaqu' && !couple) return '';
  const key = JSON.stringify([x.event, couple, zhu]) + x.date;
  let kept: Record<string, string> = {};
  try { kept = JSON.parse(localStorage.getItem(HOUR) ?? '{}') ?? {}; } catch { /* 坏了就重取 */ }
  try {
    const say = await fetchHour(x.date, { e: x.event, couple, zhu });
    const today = nowClock().day;
    try { localStorage.setItem(HOUR, JSON.stringify({ ...Object.fromEntries(Object.entries(kept).filter(([k]) => k.slice(-10) >= today)), [key]: say })); } catch { /* 存不了下次再取 */ }
    return say;
  } catch { return kept[key] ?? ''; }
}
/** 定好的日子，提醒里要带上的：还没打勾的准备、钟点、冲到谁。 */
export const pickedPlan = (today: string): Promise<PickedDay[]> => Promise.all(openDates(today).map(async (x, i): Promise<PickedDay> => {
  const prep = prepOf(x.name, x.event);
  const done = ticked(x);
  const left = (xs?: string[]) => xs?.filter((t) => !done.includes(t));
  // 只替最近的十件问钟点；做七那些不是「办」的日子，不说冲谁，也不提前 7 天说
  const act = !!x.event || !!prep;
  return { name: x.name, date: x.date, hash: x.hash, sang: x.sang, ...(act ? {} : { still: true }), far: left(prep?.far), week: left(prep?.week), eve: left(prep?.eve), ...(i < 10 ? { hour: await hourSay(x) } : {}), chong: act ? chongSay(x.date, today, x.sang) : '' };
}));

/** 办完第二天的一句、回门和车险、预产期、应景：给 notices() 的 more。 */
export function moreNotices(r: RemindSet, today: string, days: DigestDay[]): (Notice & { rank: Rank })[] {
  const out: (Notice & { rank: Rank })[] = [];
  if (r.picked) for (const x of past(today, ASK_DAYS)) {
    if (asks(x.name) && !answerOf(x)) {
      const at = `${plus(x.date, 1)}T10:00`;
      out.push({ rank: 1, at, title: askSay(x.name, '昨天', x.sang), body: x.sang ? `${nextSangSay(plus(x.date, 1)) || '往后要记的日子，都在这儿替你记着'}。` : '点开说一声，接下来的几件排给你看。', hash: '#/today' });
    }
  }
  if (r.picked) for (const f of past(today, 366).flatMap(follows)) out.push({ rank: 1, at: `${plus(f.date, -f.lead)}T${f.lead > 1 ? '10:00' : '20:00'}`, title: leftSay(f.name, f.lead, true), body: `${mdOf(f.date)}。${f.note}`, hash: `#/today?d=${f.date}` });
  // 「先放着，到时问我」的（r14-C）
  if (r.picked) for (const x of heldDates(today)) out.push({ rank: 1, at: `${x.at}T10:00`, title: `${x.name}定不定？`, body: `你看过${mdOf(x.date)}（${weekOf(x.date)}），还没定。点开再看一眼。`, hash: x.hash });
  const due = r.birth ? jiaDue(jiaNow(), today) : undefined;
  if (due) out.push({ rank: 1, at: `${plus(due, -14)}T10:00`, title: leftSay('预产期', 14, true), body: BAG, hash: FAMILY_HASH }, { rank: 0, at: `${due}T10:00`, title: '今天是预产期', body: '生了的话，点开填一下是哪天生的，满月、百日到时告诉你。', hash: FAMILY_HASH });
  // 南北小年差一天，廿三那条已经说了第二天是南方的，不连着响两次
  if (r.fest) for (const s of seasons(today).filter((x) => x.key !== 'xiaonian2')) {
    const at = plus(s.date, -3);
    out.push({ rank: 2, at: `${at}T10:00`, title: leftSay(s.name, 3, true), body: seasonSay(s, at, days.find((x) => x.d === s.date)?.h).what, hash: `#/today?d=${s.date}` });
  }
  return out;
}

/** 放进手机日历：往后 years 年，每条带回 App 的链接。自己那条写「我」。 */
export function familyIcs(list: FamilyDay[], today: string, years = 5): IcsDay[] {
  return list.map((x) => (x.name === '你' ? { ...x, name: '我' } : x)).flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today, years)].map((o): IcsDay => {
    const early = x.kind === 'birth' ? weekendBefore(o.date, today, zhiOf(x)) : undefined;
    return { title: o.title, date: o.date, note: [o.lunar && `农历${o.lunar}`, o.note, early?.say, ...careOf({ title: o.title, note: o.note, sang: x.kind === 'ji', birth: x.kind === 'birth' })].filter(Boolean).join('。'), url: `${shareBase()}#/today?d=${o.date}`, ahead: gap(o.date, tellOn(o.date, early)) };
  })).sort((a, b) => a.date.localeCompare(b.date));
}
