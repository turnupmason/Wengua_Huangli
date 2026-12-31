/**
 * 家里的日子、下一件、应景：算成首页那一行、手机提醒、日历文件要的样子。带历法库，只按需加载。全部在本机算，免费。
 */
import { doneWord, ANNIV, ASK_DAYS, asks, askSay, chainOf, cutDid, giftHash, isOp, memoOf, VAX, WORK_MOVE } from '../domain/after';
import { chosenZone, coupleKey, nianLocal, nowClock, ymd, zhuKey, type EventId } from '../domain/almanacShared';
import { bothClocks, farZone } from '../domain/placeClock';
import { minorWay, ZANG_EV } from '../domain/calendarShare';
import { shareBase } from '../domain/shareBase';
import { tripPick, worstOr } from '../domain/eventSay';
import { aheadOf, clock, eveHome, nextCall, talkAt, type Call, type CallFor } from '../domain/callHome';
import { forShop, leftSay } from '../domain/countdown';
import { fieldHelp } from '../domain/fieldHelp';
import { yearEnd } from '../domain/nearBest';
import { amAvoid, amLocal, clockSet } from '../domain/decisive';
import { atPlate, clearOf, goneSay, goSay, leftOf, tripLine } from '../domain/drive';
import type { DigestDay } from '../domain/digest';
import { careOf, dayOf, folkOn, gap, isChild, lunarMd, mdOf, occurrences, offNewYear, plus, sameSang, tellOn, weekendBefore, weekendOf, weekOf, xiangSay, zuoqiAhead, type FamilyDay } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { IcsDay } from '../domain/ics';
import { nextLunar } from '../domain/lunarNext';
import { isFish, lastNote } from './doneNote';
import { again } from '../domain/shun';
import { prepOf, stepsOf } from '../domain/nextThing';
import { type HomeDay, type Notice, type PickedDay, type Rank, type RemindSet } from '../domain/remind';
import { EVE_FAR, eveFar, inMourning, seasonHour, seasons, seasonSay, type Season } from '../domain/season';
import { isSang } from '../domain/plain';
import { hushLeft, hushed, isSecret, offLock, yunHid, yunShown } from '../domain/secret';
import { zuoqi } from '../domain/zuoqi';
import { fetchAm, fetchHour, fetchOften, readCalendar, tzName } from './api';
import type { GoDay, PackedHours } from '../domain/goodHours';
import { digest, homeNow, mineHours } from './digest';
import { tripsOf } from './talk';
import { driveDays, driveSays, goAt, ownTrip, readDrive, trips } from './drive';
import { FAMILY_HASH, elderly, mournYear, putFamily, readFamily, zhiOf, zuoqiDay } from './family';
import { HOMING, type Step } from '../domain/homeSay';
import { answerOf, DEBT, doneDates, eventState, feastOf, FU_GAP, FU_LATER, fuSet, heldDates, hereDay, isSmall, nextDays, nextSay, nextUp, openDates, owesGift, putAsk, readAsk, ticked, type Soon } from './homeLine';
import { bornKids, elderName, unborn, familyGz, jiaDue, kidDays, kidMarks, loadStore, type Jia } from './jia';
import { pickDefaults } from './pickArgs';
import { overAt } from '../domain/errand';
import { biz, comingDates, graveless, monthly, readKept, SHEET, shopNames, toldAt, type Coming } from './picked';
import { badPicks } from './pickedCheck';
import { readFollow } from './follow';
import { renoGuess, renoLeft, renoLine, renoNow } from './reno';
import { giftBack } from './gifts';
import { beforeLeft } from './guonian';
import { familyBirths, readRemind } from './remind';
import { abroadHair, abroadTodo } from './abroad';
import { farElder, homeWeeks, nextWd } from './meet';
import { closeTa } from './ta';

/** 他家的应景日子：带上他选的哪天送灶；自己定了尾牙哪天请的，节里那天不再重说（N21-4）。提醒、首页、这一周、我们家的一年都从这里取。 */
export const myFests = (today: string, all = false): Season[] => seasons(today, all, readRemind().zao).filter((s) => !openDates(today).some((x) => x.name === s.name)).map((s) => (mournYear(s.date) ? inMourning(s) : s));
const jiaNow = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

/** 「我家」里填了生日的人也算一个生日，不用再记一遍；mine：来自「我家」，在那边改；who：是哪一位（改过公历、农历用），长辈只填农历月日，没有。 */
export interface HomeEntry extends FamilyDay { /** 「今天和 TA」记的那位，在首页换人（N17-4） */ ta?: true; mine?: boolean; who?: 'bd' | 'nvBd' | number }
export function jiaBirths(today: string, j: Jia = jiaNow()): HomeEntry[] {
  return familyBirths(j).flatMap(([name, b, who], i): HomeEntry[] => {
    const l = /^农历(\d+)-(\d+)$/.exec(b);
    if (!l && !(/^\d{4}-\d{2}-\d{2}$/.test(b) && b <= today) || (typeof who === 'number' && !!j.kids?.[who] && unborn(j, j.kids[who], today)) /* 过了预产期还没生的 */) return [];
    const bd = typeof who === 'number' ? j.kids?.[who]?.bd : who && j[who];
    const solar = !l && (bd ? bd === '公历' : !elderly(name));
    return [{ id: `jia${i}`, kind: 'birth', name, ...(l ? { m: Number(l[1]), d: Number(l[2]) } : { ...(solar ? { m: Number(b.slice(5, 7)), d: Number(b.slice(8)), solar } : lunarMd(b)), from: b }), mine: true, ...(who !== undefined ? { near: true as const } : {}), ...(l ? {} : { who }) }];
  });
}
const onDay = (a: Pick<FamilyDay, 'm' | 'd' | 'solar'>, b: Pick<FamilyDay, 'm' | 'd' | 'solar'>) => a.m === b.m && a.d === b.d && !a.solar === !b.solar;
/** 「我家」里已经有这个人的生日：0 没有，1 同一天，2 填的是另一天。 */
export const inJia = (x: Pick<FamilyDay, 'kind' | 'name' | 'm' | 'd' | 'solar'>, jia: HomeEntry[]): 0 | 1 | 2 => { const y = x.kind === 'birth' ? jia.find((v) => v.name === x.name) : undefined; return y ? (onDay(x, y) ? 1 : 2) : 0; };
/** 「我家」改了谁的生日、称呼：「家里的日子」里原来和它同名同日的那条一起改，不然提醒的还是旧日子（盲审七 y13m-1）。 */
export function followJia(was: Jia, now: Jia, today: string): void {
  const a = jiaBirths(today, was), b = jiaBirths(today, now);
  for (const x of readFamily()) {
    if (inJia(x, a) !== 1) continue;
    const y = b.find((v) => v.name === x.name) ?? b.find((v) => onDay(v, x) && !a.some((p) => p.name === v.name));
    if (y && (y.name !== x.name || !onDay(x, y) || (x.from && y.from && x.from !== y.from))) putFamily({ ...x, name: y.name, m: y.m, d: y.d, solar: y.solar, ...(y.from ? { from: y.from, zhi: undefined } : onDay(x, y) ? {} : { from: undefined, zhi: zhiOf(x) || undefined }) });
  }
}
export function familyAll(today: string, j: Jia = jiaNow()): HomeEntry[] {
  const jia = jiaBirths(today, j).map((x): HomeEntry => { const z = zhiOf(x) ? '' : readFamily().find((y) => y.zhi && inJia(y, [x]) === 1)?.zhi; return z ? { ...x, zhi: z } : x; });
  const own = readFamily().filter((x) => x.from || inJia(x, jia) !== 1); // 家人发来的、和「我家」同名同日的，跟着「我家」走
  const all = [...own, ...jia.filter((x) => !own.some((y) => y.kind === 'birth' && y.name === x.name))];
  const ta = closeTa();
  if (!ta || ta.birth > today || all.some((y) => y.kind === 'birth' && (y.name === ta.name || y.from === ta.birth))) return all;
  const solar = !elderly(ta.name);
  return [...all, { id: 'ta', kind: 'birth', name: ta.name, ...(solar ? { m: Number(ta.birth.slice(5, 7)), d: Number(ta.birth.slice(8)), solar: true as const } : lunarMd(ta.birth)), from: ta.birth, mine: true, ta: true }];
}
/** 那天宴客是不是凶：键是我家的资料加日期。只记在这次打开里，等级接口自己会存。 */
const yan = new Map<string, boolean>();
const yanAsk = () => { const { couple, zhu } = pickDefaults('yanke', jiaNow(), nowClock().day); return { e: 'yanke' as const, couple, zhu }; };
/** 'own'：自己那天另有大事（搬家、领证），家里有忌日、做七的，不推那天提前过生日；请客本身不算，多半就是这顿。 */
let own = new Map<string, string>(); // 哪天不推、为什么：说得出是过年还是忌日，不只说「另有安排」（盲审六 x13m-5）
export const yanBad = () => {
  const k = JSON.stringify(yanAsk()), today = nowClock().day;
  const xi = plus(nextLunar(1, 1, plus(today, -4)).date, -1);
  own = new Map<string, string>([...[0, 1, 2, 3].map((n) => [plus(xi, n), '是过年'] as const) /* 除夕到初三，不推那天提前过生日（5.11） */, ...openDates(today).filter((x) => x.event && x.event !== 'yanke' && !isSmall(x)).map((x) => [x.date, '定了别的事'] as const), ...readFamily().filter((x) => x.kind === 'ji').flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today)].map((o) => [o.date, '有忌日'] as const))]);
  return (d: string): boolean | 'own' | undefined => (own.has(d) ? 'own' : yan.get(k + d));
};
/** 生日前头那个周末宴客凶不凶，先问好（通用的、按我家的，一样凶就不推）；给的是有没有新查到的。断网：查不到的那句就不写。 */
export async function loadYan(list: FamilyDay[], today: string): Promise<boolean> {
  const me = yanAsk(), k = JSON.stringify(me), known = yan.size;
  const sats = [...new Set(list.filter((x) => x.kind === 'birth').flatMap((x) => occurrences(x, today)).flatMap((o) => weekendOf(o.date)?.[0] ?? []))].filter((d) => plus(d, 1) >= today && !yan.has(k + d));
  await Promise.all(sats.map((d) => fetchOften(d, 2, [{ e: 'yanke' }, me]).then((r) => r.days.forEach((x) => yan.set(k + x.date, x.tiers.some((t) => /凶/.test(t.tier))))).catch(() => {})));
  return yan.size > known;
}
/** 提前两周、一个月的，记的时候已经过了那天，就退回提前 3 天说。 */
const tellOf = (x: FamilyDay, date: string, today: string, early?: { date: string }) => { const t = tellOn(date, early, x.lead); return t < today && (x.lead ?? 3) > 3 ? tellOn(date) : t; };
/** 每个日子往后最近的一次（过世还不到百日的，另加做七、百日），近的在前。 */
export function homeDays(list: FamilyDay[], today: string): HomeDay[] {
  const bad = yanBad();
  return list.flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today)].map((o): HomeDay => {
    const early = x.kind === 'birth' && o.date > today ? weekendBefore(o.date, today, zhiOf(x), bad) : undefined;
    const w2 = !early && x.kind === 'birth' && o.date > today ? weekendOf(o.date) : undefined, none = w2 && w2[0] >= today && w2.every((d) => bad(d) !== undefined); // 前头那个周末都不合适，说一声就当天过（N14f-3）
    return { title: o.title, date: o.date, tell: x.kind === 'god' ? plus(o.date, -1) : tellOf(x, o.date, today, early), ...(x.kind === 'god' ? { god: true } : {}), ...(x.near || isChild(x, o.n) ? { near: true } : {}), ...((x as HomeEntry).ta ? { ta: true } : {}), ...(isChild(x, o.n) ? { child: true } : {}), ...(x.kind === 'other' ? { plain: true } : {}), ...(o.lunar ? { lunar: o.lunar } : {}), ...(o.note ? { note: o.note } : {}), ...((say) => (say ? { early: say } : {}))([early?.say ?? (none ? `前一个周末${w2!.map((d) => bad(d) === 'own' && own.get(d)).find(Boolean) || '不宜请客'}，就当天过；要摆酒的，到「选日子」看哪天合适` /* 只说家里过，不说当天宜摆酒：和选日子「宴客开席」不打架（盲审五 w02m-6） */ : ''), x.kind === 'ji' || x.kind === 'god' ? '' : giftBack(o.title)].filter(Boolean).join('。')), ...(x.kind === 'ji' ? { sang: true } : {}), ...(x.kind === 'birth' ? { birth: true } : {}) };
  })).sort((a, b) => a.date.localeCompare(b.date));
}
const BIRTH_ASK = '说句生日快乐，问问长寿面吃了没。';
/** 从今天起下一个「几月第几个周日」：母亲节、父亲节，国内和多数地方同一天。 */
const nthSun = (today: string, m: number, n: number): string => { for (let y = Number(today.slice(0, 4)); ; y++) { const a = `${y}-${String(m).padStart(2, '0')}-01`, d = plus(a, (7 - new Date(`${a}T00:00:00Z`).getUTCDay()) % 7 + 7 * (n - 1)); if (d >= today) return d; } };
/** 人在国外的，下次给家里打电话是哪天几点（32h）：不住一起的家里人生日，除夕、元宵、端午、中秋、母亲节、父亲节里最近的一个。「我的」最上面那行、首页倒数都问它。 */
export function callNext(today: string, at?: number): Call | undefined {
  // 「这边几点」看手机：整页改按北京时间了，打电话还是照自己手上的钟
  const me = at === undefined && (today === nowClock().day || today === ymd(new Date())) ? new Date() : undefined, hour = me ? me.getHours() : at ?? nowClock().h;
  if (me) today = ymd(me);
  if (!aheadOf(today) || readAsk().call === 'x') return undefined;
  const births = familyAll(today).filter((x) => x.kind === 'birth' && !x.near && x.name && !/^[你我]$/.test(x.name)).flatMap((x) => occurrences(x, today, 2).filter((o) => !isChild(x, o.n)).map((o): CallFor => ({ who: x.name, why: o.title, date: o.date, birth: true, ask: BIRTH_ASK })));
  const eve = plus(nextLunar(1, 1, plus(today, 1)).date, -1), fest = (why: string, m: number, d: number, ask: string): CallFor => ({ who: '家里', why, date: nextLunar(m, d, today).date, ask });
  const ji = readFamily().filter((x) => x.kind === 'ji').map((x) => x.name).join(), kin = (who: string, why: string, re: RegExp, m: number, n: number): CallFor[] => (re.test(ji) ? [] /* 记着忌日的不提 */ : [{ who, why, date: nthSun(today, m, n), ask: `说句${why}快乐，问问最近身体怎么样。` }]);
  const mourn1 = mournYear(nextLunar(1, 1, today).date);
  return nextCall([...births, ...kin('妈妈', '母亲节', /[妈母]/, 5, 2), ...kin('爸爸', '父亲节', /[爸父]/, 6, 3), { who: '家里', why: '除夕', date: eve, eve: true, ask: mournYear(eve) ? '问问家里几个人一起过。' : '拜个年，问问年夜饭做了几道菜。' }, fest('大年初一', 1, 1, mourn1 ? '问问家里都好不好。' : '拜个年，说几句吉利话。'), ...(aheadOf(today) < -11 ? [fest('大年初二', 1, 2, mourn1 ? '除夕没打的，今天打。' : '除夕没打的，今天补个拜年。')] : []) /* 北美：国内初一早上是这边除夕晚上，那晚没打的，初一晚上还能打 */, fest('元宵', 1, 15, '问问汤圆吃了没，什么馅的。'), fest('端午', 5, 5, '问问粽子吃了没，咸的还是甜的。'), fest('中秋', 8, 15, '问问月饼吃了没，家里几个人一起过。')], today, hour);
}
/** 人在国外的，那位的生日换成哪天几点打电话；到了那天，过没过钟点由 homeLine.ts 照当时的钟点写（N34i-1）。不差钟点的、说过不用列的给空。 */
function birthSoon(title: string, date: string, today: string): Partial<Soon> {
  if (!aheadOf(date) || readAsk().call === 'x') return {};
  const who = title.replace(/的(农历)?生日$/, ''), c = nextCall([{ who, why: title, date, birth: true, ask: BIRTH_ASK }], today, 0);
  if (!c) return { call: { who, date } }; // 该打的那天（北美的前一晚）过了：还是说生日，当天怎么联系照钟点写
  return { name: `给${who}打生日电话`, date: c.on, show: plus(c.on, -14), is: false, hash: callNext(today)?.why === title ? `${FAMILY_HASH}?call=1` : `${FAMILY_HASH}?d=${date}`, note: `${c.clock}打。${callSay(c)}`, call: { who, date } };
}
/** 首页「家里的日子」那一行写的：记过家里人的才有（32h，组件 ui/CallGo.tsx）。 */
export const callHead = (today: string): Call | undefined => (familyAll(today).some((x) => !x.near && !!x.name && !/^[你我]$/.test(x.name)) ? callNext(today) : undefined);
export const callWhen = (x: Call) => `${farZone('', x.on) ? '你这边 ' /* 整页按北京时间的，写明是自己这边（盲审四 v19m-6） */ : ''}${mdOf(x.on)}（${weekOf(x.on)}）${x.clock}`;
/** 点开看到的：国内那时几点、说什么。 */
export const callSay = (x: Call) => `${x.there.includes(x.why) ? '' : `${mdOf(x.date)}是${x.why}。`}${x.there}。${x.ask}`;
/** 打完电话记的那一行：只存这台设备；自己开了开关的，才写进下回那条日历的备注（32j-3，默认不带）。 */
export const CALL_NOTE = 'huangli.callnote.v1', CALL_IN = '话进历';
export const callSaid = (): string => { try { const s = localStorage.getItem(CALL_NOTE)?.trim() ?? ''; return fieldHelp(s) ? '' : s; /* 像求助的不写进日历 */ } catch { return ''; } };
/** 开了「写进备注」的，那一行跟着日历这一条走：备注里一句，链接的 # 后面也带一份（不发给服务器），Safari 清掉了、从日历点回来，上回那行还在（32k-2）。 */
const said = () => (readAsk()[CALL_IN] === '1' ? callSaid() : ''), callNote = (s: string) => `${s}${said() && `\n上回说的：${said()}`}`, callUrl = () => `${shareBase()}#/wode?call=1${said() && `&hua=${encodeURIComponent(said())}`}&from=cal`;
/** 从日历点回来的：这台设备上没有那一行了，照链接里的记回来，开关也还开着。自己又记过新的，听这台设备的。 */
export function callBack(hash: string): void {
  const was = new URLSearchParams(hash.split('?')[1] ?? '').get('hua')?.trim().slice(0, 60);
  if (!was || callSaid()) return;
  try { localStorage.setItem(CALL_NOTE, was); putAsk(CALL_IN, '1'); } catch { /* 存不了，日历备注里还有 */ }
}
/** 加到日历的那一条：到这边该打的钟点响。 */
export const callIcs = (x: Call): IcsDay => { const title = `给${x.who}打电话：${x.birth ? x.why.replace(`${x.who}的`, '') : x.why}`; return { title, date: x.on, mark: `历|${title}|${x.on}`, at: [Math.ceil(x.at), Math.ceil(x.at) + 1], every: '晚上' /* 到点就响，不提前 */, note: callNote(`${x.clock}打。${callSay(x)}`), url: callUrl() }; };
/** 打完点一下「两周后再响」（32k）：同一个钟点；那边半夜的（除夕那通是零点打的）换成两边都醒着的。两周里本来就有一通的、和长辈说好每周几打的，不给。 */
export function callAgain(x: Call, today: string): IcsDay | undefined {
  const date = plus(today, 14), h = aheadOf(date), t = talkAt(date), next = callNext(today, 24) /* 今天这通不算 */;
  if (!t || closeTa()?.wd !== undefined || (next && next.on <= plus(date, 1))) return undefined;
  const there = (x.at - h + 48) % 24, same = there >= 8 && there <= 21, at = same ? x.at : t.at;
  return { title: '给家里打电话', date, mark: `历|两周后|${date}`, at: [Math.ceil(at), Math.ceil(at) + 1], every: '晚上', note: callNote(same ? `${clock(at)}打，那时国内是${at - h >= 24 ? '第二天' : at < h ? '前一天' : ''}${clock(there)}。` : `${t.say}。`), url: callUrl() };
}
const KID: Record<string, string> = { 满月: '老习俗：满月剃胎头、请满月酒，日子可以另挑', 百日: '拍张百日照，和家里人吃顿饭', 周岁: '老习俗抓周：摆上书、笔、算盘，看孩子先抓哪样' };
/** 公历生日和周岁是同一天，只说周岁。 */
export const isZhousui = (kids: HomeDay[], x: { date: string; title: string }) => kids.some((k) => k.date === x.date && k.title.slice(0, -2).split('、').includes(x.title.replace(/的(农历)?生日$/, '')));
/** 月历上标出来的：定好的、家里的（r36e-1），过去了的也留着，灰的（r36f-4）。 */
export const ownDates = (today: string): { date: string; name: string; hash: string }[] => [
  ...doneDates(today).map((x) => ({ date: x.date, name: x.name, hash: x.hash })),
  ...openDates(today).map((x) => ({ date: x.date, name: x.name, hash: x.hash })),
  ...homeAll(today).map((x) => ({ date: x.date, name: x.title, hash: `#/wode?d=${x.date}` })),
].sort((a, b) => (a.date < b.date ? -1 : 1));
/** 家里往后的每个日子：上面那些，加宝宝的满月、百日、周岁（30 天验收 L05-3：满月那天早上说「宜出行」）。hours：那天的好钟点。 */
/** 「爸爸头七」写了，日课单定的「头七」不再列一遍（盲审五 w51m-5）；替客人排的照列。 */
export const notTwice = <T extends { date: string; name: string; sang?: boolean; guest?: unknown }>(xs: T[], home: { date: string; title: string }[]): T[] => xs.filter((x) => !(x.sang && !x.guest && home.some((h) => h.date === x.date && sameSang(h.title, x.name))));
export function homeAll(today: string, j: Jia = jiaNow(), hours: Record<string, string | undefined> = {}): HomeDay[] {
  // 满月酒、剃胎头已经定了日子的，写定在哪天，不再说「另挑」（r13-B7）
  const set = openDates(today).filter((x) => x.event === 'manyue' || x.event === 'titai').map((x) => `${x.name}${dayOf(x.date, today)}`);
  const kids = kidDays(j, today).map((k): HomeDay => ({ title: k.name, date: k.date, tell: plus(k.date, -3), kid: set.length && k.name.endsWith('满月') ? `已经定好：${set.join('，')}` : KID[k.name.slice(-2)] }));
  return [...kids, ...homeDays(familyAll(today, j), today).filter((h) => !isZhousui(kids, h))]
    .map((h) => ({ ...h, care: careOf(h, hours[h.date], h.date === today, h.date === today ? nowClock().h : undefined).map(graveless(h.date)), ...(h.sang ? { on: careOf(h, hours[h.date], true).slice(1).map(graveless(h.date)) } : {}), chong: h.god ? '' : chongSay(h.date, today, false, true) })).sort((a, b) => a.date.localeCompare(b.date));
}

/** 挑中的那天家里正好有什么，一句：忌日、做七的问一声要不要换，生日、纪念日、宝宝的日子提一声（N37g-1）；就是给他过生日的不说。set：已经定了。 */
export function homeOn(event: EventId, date: string, name: string, set: boolean, /** 忌日几点上香（sangHours），没给的不说钟点 */ hour?: string): string {
  const xs = homeAll(date).filter((h) => h.date === date && !h.god), ji = xs.find((h) => h.sang), at = hour === undefined ? '' : `，${graveless(date)(xiangSay(hour))}`;
  if (ji) return isSang(name) ? '' : event === 'jisi' || event === 'saomu' ? `这天是${ji.title}，日子是定的，照常办，不用另挑。` /* 刷新、从月历点到这天的，也说一声（N26f-4） */ : event === 'kaoshi' || event === 'qiuyi' ? `这天也是${ji.title}。` : set ? `这天也是${ji.title}${at}。想换的点「换一天」。` : `这天是${ji.title}${at}，要不要换一天？`;
  const ys = xs.filter((h) => !(h.birth && /生日|寿/.test(name))), x = ys[0];
  return x ? `这天${x.kid ? '正' : '也'}是${ys.filter((h) => !h.kid === !x.kid).map((h) => h.title).join('、')}。` : ''; // 两个孩子同一天生日，两个都写（盲审七 y26f-1）
}
/** 同上，撞上忌日的写明几点上香：和今日页、「我的」同一个钟点，不写死「上午」（盲审五 w54m-3）。 */
export const homeOnAt = async (...x: [event: EventId, date: string, name: string, set: boolean]): Promise<string> => { const s = homeOn(...x); return s.includes('换一天') ? homeOn(...x, (await sangHours([x[1]]))[x[1]]) : s; };

/** 做生意的：定过开业、年后开工。 */
/** 过世那天：做七排期里填过的，或家里的日子里最近的一位。 */
export function deathDay(): string | undefined {
  return zuoqiDay() ?? readFamily().flatMap((x) => (x.kind === 'ji' && x.from ? [x.from] : [])).sort().pop();
}
/** 丧事办完，下一个要记的日子。 */
export function nextSang(today: string): { name: string; date: string } | undefined {
  const d = deathDay();
  const x = d ? zuoqi(d).find((v) => v.date >= today) : undefined;
  return x && { name: x.label, date: x.date };
}
export const nextSangSay = (today: string) => { const x = nextSang(today); return x ? `下一个要记的是${x.name}，${dayOf(x.date, today)}（${weekOf(x.date)}）` : ''; };

/** 定好的日子后面跟着的、算得出哪天的几件里要提醒的：回门、车险。周年由家里的日子记，做七、宝宝另有。自己改过哪天的照改的，去掉的不给（N02-13）。 */
interface Follows { name: string; date: string; lead: number; note: string; /** 前一晚写今晚备什么 */ eve?: string; /** 日子是估的，怎么估的：单说一件时跟在后面，一串列出来时只说一次 */ guess?: string; /** 日子是估的：提前三天那条末尾、前一晚头一句（FIT） */ tail?: string; ask?: string; /** 那天首页大字说的（homeSay.ts） */ step?: Step; /** 装修那条线上的 */ reno?: true; /** 只写在首页、「我的」，不响 */ quiet?: true; key: string; of: string }
/** 装修四步各说各的，二十天里没有一句一样；做什么、要看什么在 reno.ts。tip：那天首页大字后半句；tail：提前三天那条的末尾，没有的说怎么估的；ask、eve：前一晚，先问一声、今晚备什么。 */
const FIT: Record<string, { tip: string; tail?: string; ask: string; eve: string }> = {
  水电验收: { tip: '封墙前把管线拍下来', ask: '跟工长对一下，不对就改日子。', eve: '手机今晚充好电，拍管线要用。' },
  量门和橱柜: { tip: '先约人上门量', tail: '日子是估的，工地有早有晚，点开就能改。', ask: '先问工长是不是明天。', eve: '门朝哪边开、橱柜要几个抽屉，今晚想好。' },
  墙面瓷砖验收: { tip: '看墙平不平，砖有没有空响', tail: '这天也是估的，哪天去看先问工长。', ask: '跟工长约个钟点，没弄完就改日子。', eve: '手电筒今晚找出来，斜着照墙面，平不平一眼看出。' },
  约保洁清垃圾: { tip: '' /* reno.ts 照搬家挑没挑定 */, tail: '收尾常往后拖，日子不对点开改。', ask: '柜子还没装完的，点开改日子。', eve: '擦窗、清垃圾包不包，问价时一起问清。' },
};
function follows(x: Coming): Follows[] {
  // 装修中间那五六周，按工期接着说该看什么（N24f-3：开工以后只剩「装门还有 47 天」）
  if (x.event === 'zhuangxiu') return renoLine(x).flatMap((s) => {
    if (!s.key || s.done) return [];
    const { tip, tail, ...say } = FIT[s.name], est = s.est && { est: s.est };
    return [{ name: s.name, date: s.date, lead: 3, note: s.note!, ...say, ...(est ? { guess: renoGuess(x), tail } : {}), step: { do: s.eve!, tip: s.tip ?? tip, ...est }, reno: true as const, key: s.key, of: x.name }];
  });
  const own = readFollow();
  return followsOf(x).flatMap((f) => { const key = `${f.name}|${x.date}`, v = own[key]; return v === 'x' ? [] : [{ ...f, key, of: x.name, ...(v ? { date: v } : {}) }]; });
}
/** 写了店名的签约、装修、开业，同一家收成一块（「我的」，34i-1）；缺的那步带着店名去挑。记下的付款、合同到期，开业一周、一个月也在这一块里，对完一个月的账才散开（34j-2）；签完、装着还没挑开业的留四个月。 */
export interface ShopRow { shop: string; /** 付款、交铺、合同到期 */ memos: Coming[]; /** 开业一周、一个月 */ follows: Follows[]; steps: { step: string; xs: Coming[]; go: string }[] }
export function shopRows(today: string): ShopRow[] {
  const all = comingDates('').filter((x) => !x.guest && answerOf(x) !== 'moved');
  const follow = followRows(today);
  return shopNames().map((shop) => {
    const of = (re: RegExp) => all.filter((x) => x.name.startsWith(shop) && re.test(x.name.slice(shop.length))); // 只写「旺角」的，有了旺角开业，旺角签约也认得出
    const sign = of(/^签(约|合同|租约)$/), fit = of(/^装修$/), open = of(/^开[业张店]$/);
    const go = (e: EventId, from = '') => forShop(`#/pick?e=${e}&m=${(from > today ? from : today).slice(0, 7)}${from > today ? `&af=${from}` : ''}`, shop);
    const on = [...sign, ...fit, ...open].map((x) => x.date).sort(), after = follow.filter((f) => !f.reno && f.of.startsWith(shop)), done = open.some((x) => x.date < today || answerOf(x)) || [...sign, ...fit, ...open].some((x) => x.sheet) /* 日课单上定的：单子里没勾的就是不要，不当成欠着（盲审六 x07m-6） */;
    return { shop, memos: all.filter((x) => !x.event && x.date >= today && x.name.startsWith(shop) && ![...sign, ...fit, ...open].includes(x) /* 日课单上定的开业已在上面那几步里（盲审五 w53m） */), follows: after, live: open.length ? on.some((d) => d >= today) || after.length > 0 : on.at(-1)! >= plus(today, -120), first: on.find((d) => d >= today) ?? '9', steps: [
      { step: '签约', xs: sign, go: go('qiyue') }, { step: '装修', xs: fit, go: go('zhuangxiu', sign.at(-1)?.date) },
      { step: '开业', xs: open, go: (fit.length ? renoLine(fit.at(-1)!).at(-1)!.hash : undefined) ?? go('kaiye', sign.at(-1)?.date) }].filter((s) => s.xs.length || !done /* 开完张了，没记的那步不再叫他去挑 */) };
  }).filter((x) => x.live).sort((a, b) => a.first.localeCompare(b.first));
}
/** 往后还没到的那几件：「我的」列出来，能改能删；我们家的一年也有。 */
export const followRows = (today: string): Follows[] => past(today, 400).flatMap(follows).filter((x) => x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
function followsOf(x: Coming): Omit<Follows, 'key' | 'of'>[] {
  const c = chainOf(x.name, x.event);
  if (c === 'wed') return x.name.endsWith('（日课单上）') ? [] /* 婚期换过了，单子上旧的那天不再排一次回门（盲审七 y03m-4） */ : stepsOf(c, x.date, x.date).filter((s) => s.name === '回门').map((s) => ({ name: s.name, date: s.date!, lead: 1, note: s.note! }));
  if (c === 'car') return stepsOf(c, x.date, x.date, { name: x.name }).filter((s) => s.name === '车险续保').map((s) => ({ name: s.name, date: s.date!, lead: 14, note: '多是一年一续，看一眼保单上写的是哪天到期。', eve: '还没续的，今晚就办；新保单收好。' }));
  // 开了业的：一周、一个月各对一次账。只在首页、「我的」里写，手机不多响（quiet）
  if (c === 'open' && !x.guest && x.date <= nowClock().day) return [
    { name: `${x.name}一周`, date: plus(x.date, 7), lead: 3, quiet: true, note: '头一周的进账和开销对一遍，哪天客多、哪样好卖，记下来。' },
    { name: `${x.name}一个月`, date: plus(x.date, 30), lead: 3, quiet: true, note: '头一个月的账对一遍：房租、工钱、货款各多少，剩下的够不够下个月周转。' }];
  return [];
}
/** 往回 n 天到往后定好的，去掉改期的。 */
const past = (today: string, n: number) => comingDates(plus(today, -n)).filter((x) => answerOf(x) !== 'moved');
/**
 * 办完以后隔一阵再说一声（16 号：搬完家三个多月手机没响过；D-0042 第八节 10）：搬家一周、一个月，手术一周、一个月、三个月，成串的几件一周年。只跟着「定好的日子」那个开关。
 * at 哪天说；已经记成纪念日的、已经请过客的不再说。
 */
/** 「过三天再说」说到哪天。 */
const later = () => comingDates('').filter((x) => x.name === FU_LATER).pop()?.date;
function afterNotes(x: Coming): { at: string; title: string; body: string; hash: string; /** 不写是什么事的，说过了多久 */ t: string }[] {
  const c = chainOf(x.name, x.event), kind = c && ANNIV[c];
  const wait = later();
  const cares = isOp(x) ? ([[7, '一周', '复查约了没有？单子和病历放一起。医院约了哪天，点开记一下。'], [30, '一个月', '看一眼医院约的复查是哪天。不舒服别等，先问医生。'], [90, '三个月', '还要不要再查，问一声医生；约了哪天，点开记一下。']] as const).filter(([n]) => !fuSet(x, plus(x.date, n)) && !(wait && plus(x.date, n) <= wait) /* 说了过三天再说的，那天以前不响（r10h-2） */).flatMap(([n, t, body]) => { const v = { t, title: `${x.name.replace(/手术$/, '')}手术后${t}`, hash: `#/wode?fu=${x.date}` /* 点进来就能记约了哪天（10g-B） */ }; return [{ ...v, at: plus(x.date, n), body }, { ...v, at: plus(x.date, n + FU_GAP), body: '复查约了没有？约了哪天，点开记一下。' } /* 没理的隔三天再说一次，一共两次（D-0047 第 126 条） */]; }) : [];
  const year = kind && !readFamily().some((v) => v.kind === kind) ? stepsOf(c, x.date, x.date, { name: x.name }).filter((s) => s.date && /一周年$/.test(s.name)).map((s) => ({ at: s.date!, title: `今天是${s.name}`, body: '一年了，一起吃顿饭，拍张照。', hash: '#/wode?done=1', t: '一年' })) : [];
  if (c !== 'move') return [...cares, ...year];
  if (WORK_MOVE.test(x.name)) return [{ at: plus(x.date, 7), title: `${x.name}一周了`, body: '水、电、宽带过户了没，执照、发票、收货地址改了没，顺手查一遍。', hash: '#/wode?done=1', t: '一周' }, ...year];
  const month = plus(x.date, 30);
  const fed = comingDates(x.date).some((v) => v.event === 'yanke' && !isSmall(v) && answerOf(v) !== 'moved');
  return [
    { at: plus(x.date, 7), title: `${x.name}一周了`, body: '水、电、燃气过户了没，宽带移过来没，物业那边的车位、门禁、收房单子，点开一样样勾。', hash: `#/wode?ban=${x.date}` /* 落在那几样一样样勾的单子（16g-A） */, t: '一周' },
    { at: month, title: `${x.name}一个月了`, body: `${fed ? '' : '还没请人来暖房的，挑个周末请亲友坐坐。'}身份证、银行卡、快递的地址改了没，顺手查一遍。`, hash: fed ? `#/wode?ban=${x.date}` : `#/pick?e=yanke&m=${month.slice(0, 7)}&n=${encodeURIComponent('暖房')}`, t: '一个月' },
    ...year];
}
/**
 * 该理发了（N03-4、L03-L）：剪完满三周起，头一个合适的日子提前三天说，好先约（r02）；年前合适的周末只剩一个的，提前七天（N16）；到四周还没有合适的，就那天说，带上往后头一个合适的。
 * 哪天合适和理发页、定日卡同一处取（goodDays.ts nextCut）。断网：照四周那天说。
 */
export async function cutNote(today: string): Promise<(Notice & { rank: Rank })[]> {
  const s = eventState('titou', today);
  const cut = s.next ?? s.last; // 定好还没剪的也先排上：剪完他多半不再打开
  if (!cut) return [];
  const good = await import('./goodDays').then((m) => m.nextCut(cut)).catch(() => undefined);
  const first = good?.early ?? good?.date, late = !first || first > plus(cut, 28);
  const at = late ? plus(cut, 28) : [plus(first!, -(good?.rush ? 7 : 3)), plus(cut, 14)].sort()[1];
  if (homeNow(today).sad?.(at)) return []; // 做七没完，不催理发（N26-2）
  return [{ rank: 1, at: `${at}T10:00`, title: `${/[染烫]/.test(s.name ?? '') ? '该打理头发了' : '该理发了'}${good ? `：${good.say}合适` : ''}`, body: `上次是${mdOf(cut)}${cutDid(s.name)}${late ? '，满四周了' : ''}。${good?.early && good.early > at ? `等不到周末的，${mdOf(good.early)}（${weekOf(good.early)}）也行。` : ''}${good?.rush ? `${good.rush}。` : ''}${good?.skip ? `${good.skip}。` : ''}${good ? good.zheng && `${good.zheng}。` : '哪天方便哪天剪。'}`, hash: good ? `#/pick?e=titou&m=${good.date.slice(0, 7)}&d=${good.date}&look=1` /* 提醒说的是哪天，进来先看到哪天（N03f-2） */ : `#/pick?e=titou&m=${at.slice(0, 7)}` }];
}
const BAG = '待产包、证件先放在一起，要带什么问一下建档的医院。';
/** 刚过去七天里的忌日、做七。 */
export const jiBefore = (today: string): string[] => homeDays(familyAll(today), plus(today, -7)).filter((x) => x.sang && x.date < today).map((x) => x.date);
/** 上首页那一行的：家里的日子提前 14 天（N05-8；最晚从该说的那天起），应景的提前 3 天，回门提前 3 天，车险、预产期提前 14 天。 */
export async function soonDays(today: string): Promise<Soon[]> {
  const here = hereDay(today);
  const days = await digest().catch((): DigestDay[] => []);
  await loadYan(familyAll(here).filter((x) => occurrences(x, here).some((o) => gap(o.date, here) <= 40)), here); // 只问这份里会写到的：首页第一句等着它，半年以后的生日不在这里问
  // 宝宝满月、百日撕页里已经说了，这里不重说（homeLine.ts lineItems）
  const hours = await sangHours(homeDays(familyAll(here), here).filter((h) => h.sang && gap(h.date, here) <= 40).map((h) => h.date));
  const home = homeAll(here, jiaNow(), hours).filter((h) => !h.kid && !h.god /* 拜的神在日期下面那行说（bai.ts） */ && gap(h.date, here) <= 40).map((h): Soon => ({
    name: h.title, date: h.date, show: [h.tell, plus(h.date, -14)].sort()[0], is: true, hash: `${FAMILY_HASH}?d=${h.date}`, ...(h.sang ? { sang: true } : {}), ...(h.child ? { child: true } : {}),
    note: [[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，'), h.early, ...(h.care ?? []), h.chong].filter(Boolean).join('。'), ...(h.birth && !h.near && !/^[你我]的/.test(h.title) ? birthSoon(h.title, h.date, here) : {}),
  }));
  const call = callNext(today);
  const taken = hourTaken(today);
  // 尾牙是做生意的人过的：定过开业、开工的才放首页，别人在「我们家的一年」里看（N32、N33、N34 都碰到）
  const shop = biz(), todo = abroadTodo(today) && abroadTodo(today, await abroadHair(today, homeDays(familyAll(today), today).filter((h) => h.sang).map((h) => h.date))); // 在国外的，除夕那条从一周做一件那天起就在，点了到那张单子（N34、r08、N36 都说一直没看见）
  const fest = myFests(today).filter((s) => gap(s.date, today) <= 40 && (shop || s.key !== 'weiya') && !(todo && s.key === 'chuxi')).map((s): Soon => ({ name: s.name, date: s.date, show: plus(s.date, -3), is: true, fest: true, hash: `#/today?d=${s.date}`, note: seasonSay(s, today, taken.has(s.date) ? undefined : days.find((x) => x.d === s.date)?.h).what + (/^chuxi/.test(s.key) && eveHome(s.date) ? `${eveHome(s.date)}。` : call && !call.birth && call.date === s.date ? `给家里打电话：${callWhen(call)}。` : '') /* 当天点开也有国内零点是这边几点（N33f-1） */ }));
  if (todo) fest.push({ name: '除夕', date: plus(nextLunar(1, 1, plus(today, 1)).date, -1), show: today, is: true, fest: true, hash: '#/guonian', todo });
  const next = followRows(today).map((x): Soon => ({ name: x.reno ? x.step!.do : x.name /* 「明天验水电」，不说「明天是量门和橱柜」 */, date: x.date, show: plus(x.date, -Math.max(3, x.lead)), is: !x.reno, hash: `#/today?d=${x.date}`, note: x.note + (x.guess ?? ''), ...(x.step ? { step: x.step } : {}), ...(x.reno ? { reno: true as const } : {}) }));
  // 估的那天过了、没点「验过了」的接着问，不问的话后面几步都照估的往下排
  const site = renoNow(today), over = site && renoLine(site).find((s) => s.key && !s.done && gap(today, s.date) <= ASK_DAYS);
  if (over && over.date < today) next.push({ name: `${over.it}${over.act}吗？`, date: over.date, show: over.date, hash: '#/wode', reno: true, ask: 'after' });
  // 工地上的都办完了、最后那步还没挑的，说两个礼拜；点开就在那条线上挑
  const left = site && renoLeft(site);
  if (left && gap(today, left.since) <= 14) next.push({ name: `${left.step.name}的日子还没挑`, date: today, show: today, hash: '#/wode', reno: true, ask: 'after' });
  const due = jiaDue(jiaNow(), today);
  const baby = due ? [{ name: '预产期', date: due, show: plus(due, -14), is: true, hash: FAMILY_HASH, note: BAG, due: true }] : [];
  return [...home, ...fest, ...next, ...baby];
}

const ANIMAL = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
/** 这几天的好钟点「9–11 点」（和每天一句同一处算）：手机里有的先用，远的问服务器，一次最多 16 天；断网就没有，日子照说。 */
export const dayHours = async (dates: string[]): Promise<Record<string, string | undefined>> => Object.fromEntries(Object.entries(await dayClocks(dates)).map(([d, x]) => [d, x.h ?? '']));
/** 那天出远门避开几点，接在 eventSay roadHour 后面：和时辰盘、提醒同一个 v；今天的只留还没过的。取不到给 undefined。pick：已经挑了好钟点的，标凶的、冲他的也一起列（盲审七 y06m-3）。 */
export const roadAt = async (date: string, pick = false): Promise<string | undefined> => { const x = (await dayClocks([date]))[date], now = nowClock(), left = (s = '') => (date === now.day ? leftOf(s, now.h) : s); return x && (pick ? left(x.rest) : worstOr(left(x.worst), left(x.go?.out))); };
async function dayClocks(dates: string[]): Promise<Record<string, { h?: string; v?: string; worst?: string; rest?: string; go?: GoDay }>> {
  const near = Object.fromEntries((await digest().catch((): DigestDay[] => [])).map((d) => [d.d, d]));
  const far = [...new Set(dates)].filter((d) => !(d in near)).sort().slice(0, 16);
  const tzn = tzName(nowClock().day);
  const more = far.length ? await readCalendar<{ days?: Record<string, PackedHours> }>(`/api/almanac/digest?on=${far.join(',')}${tzn ? `&tzn=${encodeURIComponent(tzn)}` : ''}`).then((r) => Object.fromEntries(Object.entries(r.days ?? {}).map(([d, x]) => [d, mineHours(x)]))).catch(() => ({})) : {};
  return { ...near, ...more };
}
/** 忌日、做七那天几点上香：和「选日子」祭祀那天同一个钟点，到处只有这一个答案（N26f-1：排期、提醒、首页三个说法）。没有好钟点的给空，取不到的不给。 */
export async function sangHours(dates: string[]): Promise<Record<string, string | undefined>> {
  const today = nowClock().day, { couple, zhu } = pickDefaults('jisi', jiaNow(), today);
  return Object.fromEntries(await Promise.all([...new Set(dates)].filter((d) => d >= today).slice(0, 16).map(async (d) =>
    [d, await fetchHour(d, { e: 'jisi', couple, zhu }).then((t) => { const h = /(\d+)–\d+ 点/.exec(t); return h && Number(h[1]) >= 5 && Number(h[1]) < 17 ? h[0] : ''; } /* 天黑以后不叫人去上坟（盲审 s10） */).catch(() => undefined)] as const)));
}
/** 这天冲到家里谁，一句；没有给空。填了生日、出生年的都看。home：家里的日子（生日、忌日），不是办事。 */
/** 一家人一起走，那天冲到谁（37c-3）；没有给空。 */
export const chongHome = (date: string, today: string): string => { const z = CHONG(dayGz(date)[1]), all = familyGz(jiaNow(), today); return (all.length < 2 ? [] : all).filter(([, gz]) => gz[1] === z).map(([n]) => n).join('、'); };
/** 宴客那天冲到的寿星：家里谁的生日就在前后一个月里，多半是给他办的（盲审五 w18m-2）。满月、周岁的孩子不算。 */
export const hostChong = (date: string, today: string): string => {
  const z = CHONG(dayGz(date)[1]), j = jiaNow(), kids = (j.kids ?? []).map((k) => k.name || '孩子'), old = (j.elders ?? []).map((e) => elderName(e, j.elders!)), gz = familyGz(j, today);
  const near = familyAll(today).filter((x) => x.kind === 'birth' && !kids.includes(x.name) && Math.abs(Date.parse(occurrences(x, plus(date, -30))[0].date) - Date.parse(date)) <= 30 * 864e5);
  const elder = near.filter((x) => old.includes(x.name) || !gz.some(([n]) => n === x.name)); // 长辈也在这一个月里过生日的，寿星是长辈，不是顺带冲到的那位（盲审六 x16m-1）
  return (elder.length ? elder : near).filter((x) => (gz.find(([n]) => n === x.name)?.[1][1] ?? zhiOf(x)) === z).map((x) => x.name).join('、');
};
export function chongSay(date: string, today: string, sang = false, home = false, event = ''): string {
  if (event === 'qiuyi') return ''; // 躺手术台上的可能就是他，没法「避一避」；看病听医院的（盲审四 v10f-2）
  const zhi = CHONG(dayGz(date)[1]);
  // 考试、面试、报到是一个人去的：长辈、别的家里人不在场，不提（盲审七 y06m-7）
  const alone = /^(kaoshi|shangren)$/.test(event), old = alone ? ((es) => es.map((e) => elderName(e, es)))(jiaNow().elders ?? []) : [];
  const ppl = [...familyGz(jiaNow(), today).filter(([n]) => !old.includes(n)).map(([n, gz]): [string, string] => [n, gz[1]]), ...(alone ? [] : readFamily()).map((x): [string, string] => [x.name, zhiOf(x)])];
  const names = [...new Set(ppl.filter(([, z]) => z === zhi).map(([n]) => n))];
  if (!names.length) return '';
  const others = names.filter((n) => n !== '你');
  const who = `属${ANIMAL['子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi)]}的${names.join('、')}`;
  if (home) return `这天冲${who}，平常过日子照常`;
  // 寿星、办事的自己就是正主，没法「避一避」；上面那句刚劝换日子，这里不说「不用换」（盲审五 w18m-1、2）
  const host = event === 'yanke' ? hostChong(date, today) : '';
  if (host) return `这天冲寿星（${who}），改得了的另挑一天更好`;
  const calm = sang || event === 'saomu' || folkOn(event as EventId, date); // 清明上坟这类照习俗去的：冲谁照说，不劝改天（盲审七 y11m）
  if (others.length && others.length < names.length && !calm && event !== 'chuxing') return `这天冲${who}，改得了的另挑一天，改不了的办事那会儿稳着来`;
  return others.length ? `这天冲${who}，${calm ? (event ? (ZANG_EV.has(event as EventId) && minorWay(event as EventId)) || '当天留意就行' /* 立碑、扫墓、做七没有下葬那一刻（盲审七 y11m-3） */ : '入殓、下葬时回避一下') : event === 'chuxing' ? '一道走的话，路上稳着来' : '不用换日子，讲究的办事那会儿避一避'}` : `这天冲${who}，不用赶，稳着来`;
}
/** 这件事最好的一段钟点，一句（免费只给这一段）；领证、宴席、考试、看病不挑钟点。断网用上次取到的。 */
const HOUR = 'huangli.hour.v1';
export const OWN_AT: Record<string, string> = { 年后开工: '开门', 放假收工: '拜土地公' };
/** 搬宿舍、搬厂搬店的，不说「进新家门」（盲审六 x07m-9）。 */
const doorSay = (name: string, s: string) => (/宿舍|寝室/.test(name) ? s.replace('进新家门', '进宿舍') : WORK_MOVE.test(name) ? s.replace('进新家门', '搬进去') : s);
export async function hourSay(x: { event?: EventId; name: string; date: string; key?: string }): Promise<string> {
  // 年后开工：和选日子点开那天、分享出去同一个答案（server openAt）
  if (!x.event && x.name === '年后开工') return hourSay({ ...x, event: 'kaiye' }).then((t) => t.replace(/^钟点/, '开门'));
  // 日课单上给这件事定过时辰的，照单子说（盲审七 y51m-5：单子定了午时，提醒还说「上午没有吉时」）
  const at = x.event && comingDates(x.date).find((v) => v.event === x.event && v.date === x.date && v.name === x.name)?.hour;
  if (at) return `时辰定在${at.trim()}`;
  if (!x.event && OWN_AT[x.name]) return dayHours([x.date]).then((h) => seasonHour({ hour: OWN_AT[x.name] } as Season, h[x.date]));
  if (!x.event || clockSet(x.event, x.name)) return '';
  const go = x.event === 'chuxing' && goAt(x.date); // 自己定了几点走的，不再劝他换个钟点（N12-G）
  if ((x.name === '返程' || (x.event === 'chuxing' && HOMING.test(x.name))) && !go) return ''; // 票上几点就是几点，不挑钟点；没填的首页问「几点出门」（r08h-5）；回家一样，页上写着「不用看时辰」（L01i-5）
  // 日子已经定了：只说几点，不再说「都和新人相破」（r11e-1：订婚当天早上锁屏上响这一句）；定以前选日子页说过
  const say = go ? '' : await bestHour(x.event, x.name, x.date, x.key);
  const now = nowClock(undefined, x.event); // 单选了办事地的，照那边的钟点看过没过
  if (say && x.date === now.day && hourGone(say, now.h)) return ''; // 钟点都过了就不说（r35e-2：夜里 21:40 人在车上，还叫他挑 15–17 点）
  return go ? tripHour(x.date, go) : bothClocks((x.event === 'dinghun' ? say.replace(/^钟点挑/, '上门送礼挑') /* 说清是哪个钟点（N25-9） */ : say).replace(/^白天(?:剩下的吉时|的好钟点)都和新人.*退一步用(.*)$/, '钟点挑$1，白天没有更合适的' /* 光写「挑卯时」，点开时辰表却标「不推荐」，看着像打架（盲审三 t03m-2） */).replace(/^白天没有吉时，(?:.*(?:夜|凌晨).*|按方便的钟点[办走])$/, ''), x.event, x.date) /* 定都定了，当天早上不说「没有吉时、半夜可以用」（N25f-3） */;
}
/** 自己家的日课单上定的那件：定过时辰的写出来，没定的说还没定、挑哪个（盲审五 w29m-1）。今日页、「我的」、点开那张卡同一句。 */
export async function sheetHour(x: { name: string; date: string; hour?: string; sheet?: EventId; key?: string }): Promise<string> {
  if (x.hour) return `时辰定在${x.hour.trim()}`;
  if (!x.sheet) return '';
  const h = /^(?:钟点|上门送礼)挑([^；]+)/.exec(await hourSay({ event: x.sheet, name: x.name, date: x.date, key: x.key }))?.[1].replace(/进新家门$/, '');
  return h ? `时辰还没定，${x.name}挑${h}` : '时辰还没定';
}
/** 屏上写的：出远门挑几点、避开几点一起说（32k-3）；定日卡、今日首屏同一句。 */
export const hourAll = async (x: { event?: EventId; name: string; date: string }): Promise<string> => { const s = doorSay(x.name, await hourSay(x));
  // 回老家：定之前说了「只有 11–13 点能用」，定完不能一个字不提（盲审五 w30f-1）；提醒里照旧不催
  if (!s && x.event === 'chuxing' && x.name !== '返程' && HOMING.test(x.name) && !goAt(x.date)) { const h = /^钟点挑([^；]+)/.exec(await bestHour(x.event, x.name, x.date))?.[1]; return h ? `讲究的挑${h}走，票定了的照票走` : ''; }
  return x.event === 'chuxing' && s.startsWith('钟点挑') && chosenZone('chuxing') === chosenZone('') /* 避开几点是照平常用的那边算的 */ ? await roadAt(x.date, true).then(async (no) => { const c = clearOf(no, s, (await dayClocks([x.date]))[x.date]?.go); return `${tripPick(s, c.no)}${c.hit && `；${c.hit}`}`; }).catch(() => s) : x.event && s.startsWith('钟点挑') && await offJia(x.event, x.date) ? `${s}；照日课单上填的算` : s; };
/** 选日子和日课单都定了这天、单子上填的人和朝向又和「我家」不一样：说清照哪一份，免得和下面按「我家」算的看着打架。 */
const offJia = async (e: EventId, date: string) => { const a = await sheetArgs(e, date), b = a && pickDefaults(e, jiaNow(), nowClock().day, date); return !!a && !!b && (zhuKey(a.zhu) !== zhuKey(b.zhu) || coupleKey(a.couple) !== coupleKey(b.couple)); };
/** 同一天还定了别的事、挑的钟点又全撞在一起的，说一声（盲审三 t25f-2：开业、理发都只剩 7–9 点，定的时候没一句提醒）；错得开的给空。 */
export const sameHour = async (x: { event?: EventId; name: string; date: string }, today: string): Promise<string> => {
  const spans = (s: string) => [...s.replace(/(^|[，；])(最要)?避开.*/, '').matchAll(/(\d+)–(\d+) ?点/g)].map(([, a, b]) => [+a, +b]);
  // 拜神、丧事，搬家和安床安灶这类，本来就接着一起办，不提
  const with1 = (e?: string) => /^(jisi|qifu)$/.test(e ?? ''), move = (e?: string) => /^(banjia|anchuang|anzao|anmen)$/.test(e ?? '');
  const others = with1(x.event) ? [] : openDates(today).filter((v) => v.date === x.date && v.event && !v.sang && !with1(v.event) && !(move(x.event) && move(v.event)) && (v.event !== x.event || v.name !== x.name));
  const mine = others.length ? spans(await hourSay(x)) : [];
  for (const v of mine.length ? others : []) {
    const at = spans(v.hour?.trim() || await hourSay(v));
    if (at.length && mine.every(([a, b]) => at.some(([c, d]) => a < d && c < b))) return `这天${isSecret(v.name, v.event) ? '另一件事' : v.name}也是 ${at[0].join('–')} 点，赶不开的换一天`;
  }
  return '';
};
/** 当天说好的钟点过了，还剩一段能用的（「今天的好时辰已经过了，还能用的是酉时…」）；没有为空（盲审三 t06f-4）。 */
export const hourLeft = async (x: { event?: EventId; name: string; date: string }): Promise<string> => {
  if (!x.event || clockSet(x.event, x.name) || x.event === 'chuxing' /* 路上的照票走 */ || nowClock().h >= overAt(x.name, x.event)) return '';
  const { couple, zhu } = await hourArgs(x.event, x.date);
  if (x.event === 'jiaqu') return ''; // 接亲照说过的那个钟点
  const s = await fetchHour(x.date, { e: x.event, couple, zhu }).catch(() => '');
  return s.includes('还能用的是') ? s : '';
};
/** 当天说好的钟点（可能两段）全过了；一开始就没有能用的也算。 */
const hourGone = (say: string, h: number) => /^今天的好时辰已经过了/.test(say) || ((xs) => xs.length > 0 && xs.every(([, a, b]) => (Number(b) > Number(a) ? Number(b) : 24) <= h))([...say.matchAll(/(\d+)–(\d+) 点/g)]);
/**
 * 自己家的日课单上定了这天的：照单子里填的生日、朝向算，和单子上的推荐时辰同一个答案（盲审七 y07m-H1：首页叫他 9–11 点签约，单子叫他避开 7–13 点）。
 * key：'pro:哪张|…'，两张单子同一天的认得是哪张；没给的照头一张。没有单子的给空。
 * shortcut: 单子另选了办事地的没跟着换时区，只有交节那天的时辰会不一样；有人碰到再把时区一路传下去。
 */
export async function sheetArgs(event: EventId, date: string, key = ''): Promise<Pick<ReturnType<typeof pickDefaults>, 'couple' | 'zhu'> | undefined> {
  const id = key.startsWith('pro:') ? key.split('|')[0] : '';
  const g = Object.entries(readKept()).find(([g, xs]) => g.startsWith('pro:') && (!id || g === id) && xs.some((k) => k.date === date && SHEET[k.name] === event))?.[0];
  if (!g) return undefined;
  const { coupleOf, KE_TYPES, loadCommissions, zhuOfItemOf } = await import('../domain/pro');
  const c = loadCommissions().find((x) => `pro:${x.id}` === g), it = c && KE_TYPES[c.type].items.find((i) => i.ruleEvent === event);
  return it && { couple: coupleOf(c.couple) ?? undefined, zhu: zhuOfItemOf(c, it) };
}
/** 定好的那天几点好，照谁算：单子上定的照单子，别的照「我家」。 */
export const hourArgs = async (event: EventId, date: string, key?: string) => (await sheetArgs(event, date, key)) ?? pickDefaults(event, jiaNow(), nowClock().day, date);
export async function bestHour(event: EventId, name: string, date: string, sheet?: string): Promise<string> {
  const x = { event, name, date }, told = sheet?.startsWith('pro:') ? '' : toldAt(event, date)?.hour;
  if (told) return told; // 对方那边算好的（r12h-1）
  const { couple, zhu } = await hourArgs(x.event, x.date, sheet);
  if (x.event === 'jiaqu' && !couple) return '';
  const zone = chosenZone(x.event), key = JSON.stringify([x.event, couple, zhu, ...(zone ? [zone] : [])]) + x.date;
  let kept: Record<string, string> = {};
  try { kept = JSON.parse(localStorage.getItem(HOUR) ?? '{}') ?? {}; } catch { /* 坏了就重取 */ }
  const today = nowClock().day;
  // 到了当天照说过的那个钟点，不再另挑（N16-8：早上说 15 点，傍晚改口说 21 点）
  if (x.date === today && kept[key]) return kept[key];
  try {
    const say = await fetchHour(x.date, { e: x.event, couple, zhu });
    try { localStorage.setItem(HOUR, JSON.stringify({ ...Object.fromEntries(Object.entries(kept).filter(([k]) => k.slice(-10) >= today)), [key]: say })); } catch { /* 存不了下次再取 */ }
    return say;
  } catch { return kept[key] ?? ''; }
}
/** 接亲只有下午钟点的：上午接亲的照当地来，要避开哪几段一起说全（盲审七 y03m-8）。 */
export async function amSay(x: { event?: EventId; name: string; date: string }, hour: string): Promise<string> {
  const am = amLocal(x.event, x.name, hour);
  return am.startsWith('上午接亲') ? amAvoid(am, await hourArgs(x.event!, x.date).then(({ couple, zhu }) => fetchAm(x.date, { e: x.event!, couple, zhu })).catch(() => '')) : am;
}
/** 同上，接亲只有下午钟点的带上「上午接亲的……」：提醒、前一晚那张卡用（N04-13）。 */
export const hourLine = (x: { event?: EventId; name: string; date: string }): Promise<string> => hourSay(x).then((h0) => doorSay(x.name, h0)).then(async (h) => [h, await amSay(x, h)].filter(Boolean).join('。'));
/** 出远门填了几点走的：那个钟点怎样（N12-6）。避开的钟点和提醒同一份。 */
export async function tripHour(date: string, at: string): Promise<string> {
  const car = !!readDrive().on, [ds, best, said] = await Promise.all([dayClocks([date, ...(at >= '23:00' ? [plus(date, 1)] : [])]) /* 一个多月以后的也当场说要不要避开（盲审三 t02m-3） */, bestHour('chuxing', '出远门', date), car ? driveSays(date, [date], 1) : undefined]);
  const g = atPlate(at, ds[date]?.go, ds[plus(date, 1)]?.go), now = nowClock();
  if (car && date === now.day && now.h > Number(at.slice(0, 2)) + Number(at.slice(3)) / 60) return goneSay(at, g?.out, now.h);
  return goSay(at, g?.v, date === now.day ? best.replace(/(\d+)–(\d+) 点/g, (x, a, b) => ((+b > +a ? +b : 24) <= now.h ? '' : x)) /* 过了的不叫他改过去 */ : best, car, g?.xiong, !!said?.[date]?.road, g);
}
/** 出车那几天，一趟一行：首页点开「今天出车」、这一周，同一份。days 从近到远，钟点只到往后 35 天。 */
export async function tripLines(today: string, days: string[]): Promise<{ date: string; say: string }[]> {
  if (!days.length) return [];
  const [said, hours] = await Promise.all([driveSays(today, days, gap(days[days.length - 1], today) + 1), digest().catch((): DigestDay[] => [])]), x = readDrive();
  return days.map((date) => { const h = hours.find((v) => v.d === date); const at = goAt(date, x), g = at ? atPlate(at, h?.go, hours.find((v) => v.d === plus(date, 1))?.go) : undefined; return { date, say: tripLine(at, g?.v ?? h?.go?.out, said[date], g?.xiong, g) }; });
}
/** 每月都记的，一次排三个月：不常打开的也接着响。 */
const months = (x: Coming): Coming[] => { const b = monthly(x.date, plus(x.date, 1)), c = monthly(x.date, plus(b, 1)); return [x.date, b, c].map((date) => ({ ...x, date, hash: `#/today?d=${date}` })); };
/** 定好的日子，提醒里要带上的：还没打勾的准备、钟点、冲到谁。 */
export const pickedPlan = async (today: string): Promise<PickedDay[]> => {
  const drive = readDrive(), cars = driveDays(today, 32).filter((d) => !ownTrip(d)) /* 回老家、返程照它自己的提醒（r03h-2） */, said = cars.length ? await tripsOf(today, 32) /* 两周没点开的，后面那几条也认得他出车（N12f-6） */ : {}, own = trips();
  const go = async (date: string, best: () => Promise<string>) => { const at = date && goAt(date, drive); return at ? { go: at, hour: await tripHour(date, at) } : { hour: await best() }; };
  const bad = await badPicks(openDates(today).slice(0, 10)).catch(() => new Map<string, { ask?: string }>());
  // 常跑车的：出车那几天只在当天早上说一句，不用前一晚叫他备东西
  const rows = await Promise.all(cars.map(async (date): Promise<PickedDay> => ({ name: own.find((x) => x.date === date)?.name ?? '出车', date, hash: `#/pick?e=chuxing&m=${date.slice(0, 7)}&d=${date}`, drive: said[date]?.s ?? '', ...((at) => (at ? { go: at } : {}))(goAt(date, drive)) })));
  return [...rows, ...await Promise.all(comingDates(today).filter((x) => x.every || !answerOf(x)) /* 这个月交过的，下个月照响（N38f-2） */.flatMap((x) => (x.every ? months(x) : [x])).filter((x) => !answerOf(x)).filter((x) => !(x.event === 'chuxing' && cars.includes(x.date))).map(async (x, i): Promise<PickedDay> => {
  const memo = memoOf(x);
  if (memo) return { name: x.name, date: x.date, hash: x.hash, memo, ...(isSecret(x.name, x.event) || yunHid(x.name) ? { hide: hushed(x.name) || yunHid(x.name) ? 'own' as const : true as const, still: true as const } : {}) }; // 标题不说的，正文也不说（N32-15）
  const back = x.event || x.sang ? '' : giftBack(x.name); // 去别人家吃席的，前一晚说一声上回他给了多少（N19 要什么）
  const prep = back ? undefined : prepOf(x.name, x.event);
  const done = ticked(x);
  const left = (xs?: string[]) => (x.guest ? undefined : xs?.filter((t) => !done.includes(t)));
  // 只替最近的十件问钟点；做七那些不是「办」的日子，不说冲谁，也不提前 7 天说
  const act = !!x.event || !!prep;
  // 理发、约饭这类小事只说前一晚和当天（L03-C、N14-4）；请客、暖房要备桌，照旧提前说
  const small = isSmall(x);
  const feast = feastOf(x);
  const b = bad.get(`${x.event}|${x.date}`);
  return { name: x.name, event: x.event, ...((z) => (z ? { zone: z } : {}))(x.event && farZone(x.event, x.date)), ...(b ? { bad: b } : {}), ...(feast ? { show: feast.party } : {}), ...(offLock(x.name, x.event) ? { hide: hushed(x.name) || yunHid(x.name) ? 'own' as const : true as const } : {}), date: x.date, hash: x.hash, sang: x.sang, ...(act && !small ? {} : { still: true }), ...(small ? { small: true } : {}), ...(x.set ? { set: x.set } : {}), now: left(prep?.now), d90: left(prep?.d90), far: left(prep?.far), d14: left(prep?.d14), week: x.guest ? ['跟客人再对一遍日子和钟点'] : left(prep?.week), eve: x.guest ? ['单子再看一眼'] /* 要备的是客人家的事，不叫师傅备（N39g-5） */ : back ? [back] : prep && [...left(prep.eve)!, ...(lastNote(x, today) && !isFish(x) ? ['上回查出来多少，点进来看'] : [])], ...(i < 10 ? await go(x.event === 'chuxing' ? x.date : '', async () => (x.hour ? `时辰定在${x.hour}` : x.sheet && !x.event ? sheetHour(x) : hourLine(x))) : {}), ...((t) => (t && again(t) ? { last: t.replace(/[。，]$/, '') } : {}))(isFish(x) ? lastNote(x, today)?.t : ''), chong: act ? chongSay(x.date, today, x.sang, false, x.event) : '' };
}))];
};

/** 自己定的那件已经说了钟点的日子：同一天的节日那行不再说另一个（N22-4）。 */
export const hourTaken = (today: string) => new Set(openDates(today).filter((x) => x.event && !clockSet(x.event, x.name)).map((x) => x.date));
/** 满 n 个月的那天；那个月没有这一号的取月底（1/31 → 2/28）。 */
const monthsOn = (d: string, n: number) => { const [y, m, day] = d.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)); return `${last.toISOString().slice(0, 8)}${String(Math.min(day, last.getUTCDate())).padStart(2, '0')}`; };
/** 过节前一晚：今晚先备什么。 */
const FEST_EVE: Record<string, string> = { laba: '煮粥的豆子、米今晚泡上，明天早上好煮。', xiaonian: '供灶君的糖果、清茶今晚备好，明天傍晚以后送灶。擦窗、扫尘，明天也能动手。', chuxi: '春联、红包今晚找出来，年夜饭的菜再对一遍。' };
/** 问一句的那条点进来，首页那一行直接摊开，问话在最上面（16g-A：明天有生日的，问话收在「另有 3 件」里）。 */
const ASK_HASH = '#/today?ask=1';
/** 办完第二天的一句、回门和车险、预产期、应景：给 notices() 的 more。 */
export function moreNotices(r: RemindSet, today: string, days: DigestDay[]): (Notice & { rank: Rank; own?: true })[] {
  const out: (Notice & { rank: Rank; own?: true })[] = [];
  const dark = (x: { name: string; event?: EventId }) => (r.full ? hushed(x.name) || yunHid(x.name) : offLock(x.name, x.event));
  if (r.picked) for (const x of past(today, ASK_DAYS)) {
    // 请完客第二天：趁还记得，谁随了多少记一笔（N19g-1）；那天已有别的（忌日、做七）就往后让。已经记过的不问
    const told = owesGift(x) && readAsk().gift !== x.date /* 首页点过「不用了」的 */, fed = feastOf(x)?.party ?? x.name, ask = (d: string) => (d === plus(x.date, 1) ? `昨天${fed}，谁随了多少？` : `${fed}办完了，谁随了多少？`);
    if (told && !dark(x) && (!asks(x.name, x.event) || answerOf(x))) out.push({ rank: 1, at: `${plus(x.date, 1)}T10:00`, move: ask, title: ask(plus(x.date, 1)), body: '趁还记得，点开记一笔，下回回礼好翻。', hash: giftHash(x.name, x.date) });
    if (asks(x.name, x.event) && !answerOf(x) && !(readDrive().on && x.event === 'chuxing' && !ownTrip(x.date)) /* 常跑车的不一趟趟问（N12-3）；回老家、旅游照问 */) {
      const at = `${plus(x.date, 1)}T10:00`;
      if (dark(x)) { out.push({ rank: 1, at, title: '昨天那件事，办得怎么样？', body: '点开说一声。', hash: `${ASK_HASH}&on=${x.date}` }); continue; }
      out.push({ rank: 1, at, title: askSay(x.name, '昨天', x.sang, x.event), body: x.sang && !x.guest ? `${nextSangSay(plus(x.date, 1)) || '往后要记的日子，都在这儿替你记着'}。` : VAX.test(x.name) ? '点开说一声，下一针哪天也记上。' : `点开说一声。${told ? '谁随了多少，也趁记得记一笔。' : ''}` /* 不一定有下一件，不先许（r09d-2） */, hash: `${ASK_HASH}&on=${x.date}` });
    }
  }
  // 说好还钱的那天过了，第二天问一声（N32-14）；锁屏不写是什么
  if (r.picked) for (const x of openDates(today)) if (x.name === DEBT) out.push({ rank: 1, at: `${plus(x.date, 1)}T10:00`, title: '昨天那件事，办了没有？', body: '点开说一声。', hash: ASK_HASH });
  // 「过三天再说」的那天说过一次还没理的，隔三天再说一次，往后不再说（r10h-2）
  const w = later(), op = w && past(today, 120).find((x) => isOp(x) && x.date < w && !fuSet(x, w));
  if (r.picked && op) out.push({ rank: 1, at: `${plus(w, FU_GAP)}T10:00`, title: '你记下的事，约了没有？', body: '约了哪天，点开记一下。', hash: `#/wode?fu=${op.date}` });
  // 考完、入职第二天：成绩哪天出、哪天发工资（N07-C）
  if (r.picked) for (const x of past(today, ASK_DAYS)) if (nextUp(x) && x.event !== 'qiyue' && !dark(x)) out.push({ rank: 1, at: `${plus(x.date, 1)}T10:00`, title: nextSay(x), body: '点开记下，到那天说一声。', hash: ASK_HASH });
  // 签完一个星期，付款哪天还没记的，说一次就好（r31-30-1：首页问到第七天就收了，手机一声不响）
  if (r.picked) for (const x of past(today, 7)) if (x.event && !dark(x) && !x.guest && readAsk()[`${x.name}|${x.date}`] !== 'x' && nextDays(x.name, x.event, today).some((v) => v.what.endsWith('付款'))) out.push({ rank: 1, at: `${plus(x.date, 7)}T10:00`, title: '付款是哪天？记一下，到时叫你', body: `${mdOf(x.date)}${doneWord(x.name, x.event)}。点开就能记；已经付过的不用管。`, hash: '#/wode?done=1&jot=1' });
  // 定了请客的，满月、百日、周岁正日子也说一声（N27-3：百日宴定在后面，百日那天一个字没提）；开了「家里的日子」的，那边会说
  if (r.picked && !r.birth) for (const x of openDates(today)) if (!dark(x)) { const f = feastOf(x); if (f && f.date > today) out.push({ rank: 0, at: `${f.date}T08:00`, title: `今天宝宝${f.name}`, body: `恭喜。${KID[f.name]}。`, hash: `${FAMILY_HASH}?d=${f.date}` }); }
  // 剃完胎头到百日，中间两个多月没一句（r23-A）：百日前四周说订桌的事；定了百日宴的不说
  if (r.picked || r.birth) for (const k of kidDays(jiaNow(), today)) if (k.name.endsWith('百日') && !openDates(today).some((x) => /百日/.test(x.name))) out.push({ rank: 1, at: `${plus(k.date, -28)}T10:00`, title: leftSay(k.name, 28, true), body: '想摆百日宴的，这几天先定哪天、订桌子；不请客的，约个百日照就好。', hash: `#/pick?e=bairi&m=${k.date.slice(0, 7)}` });
  // 满月到百日之间没一句跟宝宝有关的（r23-A）：满两个月起每个月翻一下接种本；双胞胎并成一条
  if (r.birth) {
    const ms = new Map<string, { n: string; who: string[]; to: string }>();
    for (const k of bornKids(jiaNow(), today)) if (/^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today) for (const [m, n] of [[2, '两'], [3, '三'], [4, '四'], [5, '五'], [6, '六'], [7, '七'], [8, '八'], [9, '九'], [10, '十'], [11, '十一']] as const) { // 说了每个月就每个月（r23f-1）
      const at = monthsOn(k.birth, m), x = ms.get(at) ?? { n, who: [], to: kidMarks(k.birth).find(([, d]) => d >= at)?.[1] ?? at };
      if (at >= today) ms.set(at, { ...x, who: [...x.who, k.name || '宝宝'] });
    }
    for (const [at, x] of ms) out.push({ rank: 1, at: `${at}T10:00`, title: `${x.who.join('、')}满${x.n}个月了`, body: '翻一下接种本，这个月有针要打的先约好；没有的，量量身高体重，写在本子上。', hash: `${FAMILY_HASH}?d=${x.to}` /* 落在「宝宝的日子」那张卡 */ });
  }
  // 提前几天说一次，前一晚 8 点一定再说一次（N24g-7）；点开落在「我的」那一行，日子不对就地改
  if (r.picked) for (const f of followRows(today)) if (!f.quiet) {
    const hash = `#/wode?d=${f.date}`, eve = f.lead > 1;
    if (eve) out.push({ rank: 1, at: `${plus(f.date, -f.lead)}T10:00`, title: leftSay(f.name, f.lead, true), body: `${dayOf(f.date, plus(f.date, -f.lead))}。${f.note}${f.tail || f.guess || ''}`, hash });
    out.push({ rank: eve ? 1 : 0, at: `${plus(f.date, -1)}T20:00`, ...(f.guess ? { title: `按估的日子，明天该${f.step!.do}了`, body: `${f.ask}${f.eve}` } : { title: leftSay(f.name, 1), body: `${mdOf(f.date)}。${f.eve ?? f.note}` }), hash });
  }
  // 「先放着，到时问我」的（r14-C）
  if (r.picked) for (const x of heldDates(today)) x.asks.forEach((d, i) => {
    const n = gap(x.date, d), far = n > 45 ? `还有 ${Math.round(n / 30)} 个月` : `还有 ${n} 天`, day = `${dayOf(x.date, d)}（${weekOf(x.date)}）`;
    out.push({ rank: 1, at: `${d}T10:00`, hash: x.hash, ...(dark(x) ? (n <= 5 ? { title: '你先放着的那天快到了', body: '去不去，点开说一声。' } : { title: '你先放着的那天，定不定？', body: '点开再看一眼。' })
      : n <= 5 ? { title: `${x.name}就在 ${n} 天后，定不定？`, body: `你看过${day}，不要这天了也点一下。` }
      : i % 2 ? { title: `${x.name}想好了没？`, body: `你留着的${day}，${far}。还没想好就再放放。` }
      : { title: `${x.name}定不定？`, body: `你看过${day}，${far}，还没定。点开再看一眼。` }) });
  });
  if (r.picked) for (const x of past(today, 366)) for (const f of afterNotes(x)) { const title = dark(x) ? `你记下的那件事，过去${f.t}了` /* 不是「今天有件」：那件事早办完了（10g-B） */ : f.title; out.push({ rank: 1, at: `${f.at}T10:00`, ...(/^今天/.test(f.title) ? {} : { move: (d: string) => (gap(d, f.at) > 3 ? title.replace(/一周(?=了?$)/, '一周多').replace(/个月(?=了?$)/, '个多月') : title) }), title, body: dark(x) ? '后面还有一样要记的，点开看。' : f.body, hash: f.hash }); }
  const due = r.birth ? jiaDue(jiaNow(), today) : undefined;
  if (due && !yunShown()) out.push({ rank: 1, at: `${plus(due, -14)}T10:00`, title: hushLeft(14), body: '要备的，点开看一眼。', hash: FAMILY_HASH }, { rank: 0, at: `${due}T10:00`, title: hushLeft(0), body: '点开说一声。', hash: FAMILY_HASH });
  else if (due) out.push({ rank: 1, at: `${plus(due, -14)}T10:00`, title: leftSay('预产期', 14, true), body: BAG, hash: FAMILY_HASH }, { rank: 0, at: `${due}T10:00`, title: '今天是预产期', body: '生了的话，点开填一下是哪天生的，满月、百日到时告诉你。', hash: FAMILY_HASH });
  // 南北小年差一天，廿三那条已经说了第二天是南方的，不连着响两次
  if (r.fest) for (const s of myFests(today).filter((x) => (r.zao || x.key !== 'xiaonian2') && (biz() || r.ya || x.key !== 'weiya') /* 不做生意的不提尾牙（r37-6、r31） */)) {
    // 已经定了年后哪天开工、开门的，不再说「照习俗，不用另挑」（N21f-10）
    if (s.key === 'kaigong' && openDates(today).some((x) => /开工|复工|开门|开业|开张/.test(x.name) && Math.abs(gap(x.date, s.date)) <= 12)) continue;
    // 拜天公是初八夜里的事，前一晚说（L04-F）
    if (s.key === 'chujiu') { out.push({ rank: 2, at: `${plus(s.date, -1)}T20:00`, title: leftSay(s.name, 1, true), body: `${s.what}今晚就备供。`, hash: `#/today?d=${s.date}` }); continue; }
    // 提前三天说完又忘了：腊八、小年、除夕前一晚再说一次（N15-5），只说今晚要备的，三天里不念两遍老习俗
    const eve1 = FEST_EVE[s.key.replace(/\d$/, '')];
    if (eve1) out.push({ rank: 2, at: `${plus(s.date, -1)}T20:00`, title: leftSay(s.name, 1, true), body: !s.mourn ? eve1 : mournYear(s.date, 100) ? '要拜祖先的，东西今晚备好，早点休息。' /* 一百天以内不催年夜饭（D-0047 第 155 条） */ : eve1.replace('春联、红包今晚找出来，', '') /* 家里头一年：只说年夜饭 */, hash: `#/today?d=${s.date}` });
    // 人在国外的，除夕当天再说一声国内几点跨年（N33-3）；北美那边早上就跨年了，早些响
    const eve = s.key === 'chuxi' && eveHome(s.date);
    if (eve) out.push({ rank: 2, at: `${s.date}T${aheadOf(s.date) <= -14 ? '07:00' : '10:00'}`, title: '今天除夕', body: `${eve}。给家里打个电话${s.mourn ? '' : '，拜个年'}。`, hash: `#/today?d=${s.date}` });
    if (s.key === 'chuyi') continue; // 除夕头一天刚提前说过，前一晚又说
    const at = offNewYear(plus(s.date, -3));
    out.push({ rank: 2, at: `${at}T10:00`, title: leftSay(s.name, gap(s.date, at), true), body: seasonSay(s, at, hourTaken(today).has(s.date) ? undefined : days.find((x) => x.d === s.date)?.h).what, hash: `#/today?d=${s.date}` });
  }
  // 人在国外的：元宵、端午、中秋，国内天亮了就说一声可以打电话（除夕上面说了，生日跟着家里的日子）
  const call = r.fest || r.call ? callNext(today) : undefined;
  // 初一、初二那通：除夕当天已经说过一声，开着「过节」的不连着催，点了那一通才响；这里接着排后面的节
  const nian = (x?: Call) => /^大年/.test(x?.why ?? ''), fest = nian(call) ? callNext(plus(call!.on, 3), 0) : call;
  if (r.fest && fest && !fest.birth && !fest.eve) out.push({ rank: 2, at: `${fest.on}T${String(Math.ceil(fest.at)).padStart(2, '0')}:00`, own: true, title: '给家里打电话，这会儿正好', body: callSay(fest).replace('那时', '现在'), hash: `${FAMILY_HASH}?call=1` });
  // 说好每周几给家里长辈打电话的，到点说一声，往后三回（08i-2）
  const ta = r.fest || r.call ? closeTa() : null;
  if (ta?.wd !== undefined && farElder(ta)) for (const n of [0, 7, 14]) { const d = plus(nextWd(today, ta.wd), n), t = talkAt(d); if (t && !yearEnd('', d) && !homeWeeks(today, ta.wd).includes(d)) out.push({ rank: 2, at: `${d}T${String(Math.ceil(t.at)).padStart(2, '0')}:00`, own: true, title: `给${ta.name}打电话，这会儿正好`, body: `${t.say}。`, hash: '#/today?ta=1' }); }
  // 除夕前三十五天说一声：寄东西、订年夜饭、买票，这会儿定还来得及（N34）
  const xi = plus(nextLunar(1, 1, today).date, -1), far = (d: string) => `离除夕还有 ${gap(xi, d)} 天`, la = (n: number) => nextLunar(12, n, plus(xi, -35)).date; // 这个除夕前的腊月，过了那天也还是它
  // 只点了这一通的：到那天那个钟点说一声
  const one = (r.fest && !nian(call)) || !r.call || r.call < today ? undefined : [call, nextCall([{ who: '家里', why: '除夕', date: xi, eve: true, ask: '拜个年，问问年夜饭做了几道菜。' }], '', 0, undefined, -1)].find((x) => !!x && x.on === r.call && !x.birth);
  if (one) out.push({ rank: 1, at: `${one.on}T${String(Math.ceil(one.at)).padStart(2, '0')}:00`, own: true, title: '给家里打电话，这会儿正好', body: callSay(one).replace('那时', '现在'), hash: `${FAMILY_HASH}?call=1` });
  const busy = (d: string) => !!r.fest && !mournYear(d, 100); // 过世一百天以内，不催过年要办的（D-0047 第 155 条）
  const at35 = offNewYear(plus(xi, -EVE_FAR));
  if (busy(at35)) out.push({ rank: 2, at: `${at35}T10:00`, title: far(at35), move: far, body: `${eveFar(!nianLocal() /* 东京、曼谷和国内只差一小时，也不提火车票（D-0047 第 149 条） */)}${nianLocal() ? '点开看过年安排。' : '一周做一件，点开看这周的。'}` /* 火车票半个月前才开卖 */, hash: '#/guonian' });
  // 开了「过节」的，过了腊八说头一次过年安排（腊八当天有节俗那句，错开一天），腊月十九再说一次（N02-7：年前剪头、搬家、开门的日子，一月中就该看）
  if (r.fest) for (const [n, title] of [[9, '过了腊八就是年'], [19, '快过年了']] as const) {
    const at = la(n);
    if (!busy(at)) continue;
    const xs = beforeLeft(at, xi).join('、'); // 页面上还列着的才说（N02f-4）；办过的、定好的不提（16g-B）
    out.push({ rank: 2, at: `${at}T10:00`, title, move: (d) => (n === 19 || d < la(17) ? title : '') /* 一直没空着的早上，就只说腊月十九那次 */, body: n === 9 && xs ? `年前想${xs}的，哪几天合适，点开看过年安排。` : `小年、除夕、初一哪天做什么${xs ? `，年前哪几天宜${xs}` : ''}，点开看过年安排。`, hash: '#/guonian' });
  }
  return out;
}

/** 加到日历：往后 years 年，每条带回 App 的链接。自己那条写「我」。 */
export async function familyIcs(list: FamilyDay[], today: string, years = 5): Promise<IcsDay[]> {
  await loadYan(list, today); // 只问最近一次的；往后几年还没查的不写「提前过」
  const bad = yanBad();
  return list.map((x) => (x.name === '你' ? { ...x, name: '我' } : x)).flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today, years)].map((o): IcsDay => {
    const early = x.kind === 'birth' ? weekendBefore(o.date, today, zhiOf(x), bad) : undefined;
    return { title: o.title, date: o.date, note: [o.lunar && `农历${o.lunar}`, o.note, early?.say, ...(x.kind === 'birth' && x.near && o.n === 1 ? [KID.周岁] /* r23f-5 */ : careOf({ title: o.title, note: o.note, sang: x.kind === 'ji', birth: x.kind === 'birth', near: x.near, child: isChild(x, o.n), date: o.date }).map(graveless(o.date)))].filter(Boolean).join('。'), url: `${shareBase()}#/today?d=${o.date}&n=${encodeURIComponent(o.title)}&yr=1&from=cal` /* 清掉以后点回来认得是谁的日子（32d-2），记回去还是每年来（32h-2） */, ahead: gap(o.date, tellOn(o.date, early, x.lead)) };
  })).sort((a, b) => a.date.localeCompare(b.date));
}
