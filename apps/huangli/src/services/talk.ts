/**
 * 每天说什么（domain/talk.ts）要的资料：四格、家里的情况。提醒、小组件、手机日历、今日页头一句都从这里取，同一天同一份资料就是同一句。
 * 算好的记在本机 huangli.talk.v1（能重算，不带走）：只为下次打开、断网时不用等，资料到了一律照当场算的，不拿存着的当准（第二十九批）。
 */
import { EVENT_LIST, nowClock, showLabel, ZODIAC, type AlmanacLeafData } from '../domain/almanacShared';
import { bigLeft, mineDays, type DigestDay } from '../domain/digest';
import { leafDay } from '../domain/leafDay';
import { cellCode, saidShort } from '../domain/shun';
import { CHONG, dayGz } from '../domain/ganzhi';
import { isYoung, slowTo, type ForMe } from '../domain/forMe';
import { atPlate, avoidSay, type Trip } from '../domain/drive';
import { taishenTop } from '../domain/taishen';
import { DAY_TIP, HOBBY_TIP, HOME_TIP, WEEK_TIP, YOUNG_TIP, cellsOf, leadPlan, nianOf, pubSay, talkOf, tipSay, type Talk } from '../domain/talk';
import { jianTips } from '../domain/dayTip';
import { dueOn, homeTip, isJot, shopDay } from '../domain/homeSay';
import { fetchLeaf } from './api';
import { busyOn, digest, farDigest, homeNow, mineDay, myDigest } from './digest';
import { driveDay, driveSays, goAt, readDrive } from './drive';
import { calSx, chongFamily, expecting, jiaNames, leadBirth, loadStore, meBirth, meSide, wifeLead, withSx, type Jia } from './jia';
import { gap as daysTo, plus } from '../domain/familyDays';
import { mournYear } from './family';
import { HUSH, isSecret, offLock, yunShown } from '../domain/secret';
import { eventState } from './homeLine';
import { comingDates, following } from './picked';
import { hobbyOf } from './rounds';

const TALK = 'huangli.talk.v1';
const jiaNow = (): Jia => { const s = loadStore(); return withSx(s.sets[s.cur] ?? {}); };

export function readTalks(): Talk[] {
  try {
    const xs: unknown = JSON.parse(localStorage.getItem(TALK) ?? '[]');
    return Array.isArray(xs) ? xs.filter((x): x is Talk => /^\d{4}-\d{2}-\d{2}$/.test(x?.d) && typeof x.say === 'string' && typeof x.key === 'string') : [];
  } catch { return []; }
}
/** 过去的只留 8 天：补记「顺不顺」时照抄那天首页说的那句（domain/shun.ts saidShort）、那四格（05h-5）。没打开过首页的也留：通知一周说几回大事要往前数（remind.ts bigDays）。今天上过屏的那两样，排提醒时重算的不盖掉。 */
export function saveTalks(xs: Talk[], today: string) {
  const had = readTalks(), old = had.filter((x) => x.d < today && x.d >= plus(today, -8)), now = had.find((x) => x.d === today);
  try { localStorage.setItem(TALK, JSON.stringify([...old, ...xs.filter((x) => x.d >= today).map((x) => (x.d === today && !x.said && now?.said ? { ...x, said: now.said, f: now.f } : x))])); } catch { /* 记不下：下次打开多等一会儿 */ }
}

/** 哪几天要说出远门的事：开了「带上跑长途避开几点」的天天说；常跑车的在选的那几天说，一天没选的不变（r03h-2：只点开那个链接，头一句就换了）；别的只在定好走的那天说，前后几天不说（票都定了还听「不好走，改 23 日」，r35-A、r35-E），光看过、没定的不说（r25-A1、r27-C2）。 */
export const farOn = (today: string): ((d: string) => boolean) => {
  const x = readDrive();
  if (x.far && !x.wd) return () => true;
  if (x.on === false) return () => false;
  const ts = comingDates(today).filter((v) => v.event === 'chuxing').map((v) => v.date);
  return (d) => ts.includes(d) || driveDay(d, x);
};
/** 家有孕妇的，这天胎神在哪（和今日页同一句）；没有给空。 */
export const taiOf = (j: Jia) => (d: string) => (expecting(j, d) ? taishenTop(d) : '');
/** 给锁屏、桌面、手机日历的：打开了「锁屏上不写怀孕的事」的不写胎神（盲审七 y56f-5）。 */
export const lockTai = (j: Jia) => (yunShown() ? taiOf(j) : () => '');
/** 这天冲主事的人（大事听他的）或拿手机的本人时，怎么称呼。 */
export function clashOf(j: Jia, today: string) {
  if (!leadBirth(j) && !j.sx) return () => '';
  const names = jiaNames(j), who = [names[wifeLead(j) || (!j.birth && !j.single) ? 1 : 0], names[meSide(j)]];
  return (d: Pick<DigestDay, 'c' | 'g'>) => { const hit = chongFamily(j, d.c, today, d.g); return who.find((n) => hit.some((x) => x.name === n)) ?? ''; };
}
/** 常出门的，这些天各说哪一句。和提醒「今天出车」同一句。怀着的、坐月子的不拿出门说事。 */
export const tripsOf = async (today: string, n = 16): Promise<Record<string, Trip>> => {
  const car = readDrive(), all = Array.from({ length: n }, (_, i) => plus(today, i)).filter(farOn(today));
  if (!all.length || ((j) => expecting(j, today) || (j.kids ?? []).some((k) => k.birth <= today && daysTo(today, k.birth) < 42))(jiaNow())) return {};
  const says = await driveSays(today, all, n);
  if (!car.on && !car.far) return says;
  // 打头就写避开几点，好走的日子前面加半句，填了平常几点走的后面接一句（r03g-1、r03h-2）；钟点没取到就只剩好走那半句
  const v = new Map((await digest().catch(() => [])).map((x) => [x.d, x]));
  return Object.fromEntries(all.map((d) => [d, v.has(d) ? { ...says[d], s: avoidSay(v.get(d)!.go?.out ?? '', says[d]?.s, goAt(d, car), '', atPlate(goAt(d, car) ?? '', v.get(d)!.go, v.get(plus(d, 1))?.go)) } : says[d] ?? { s: '' }]));
};
/** 三天内看过日子、还没定也没办过的那件事，黄历上叫什么：明天忌栏正点着它的，晚上那条说一声（r35h-1）。瞒着的不说；出远门照 farOn，光看过的不说。 */
const mindOf = (today: string) => (d: string) => { const e = EVENT_LIST.find((v) => v.id === following(d) && v.id !== 'chuxing'), s = e && eventState(e.id, today); return e && !s!.next && !s!.rest && !isSecret(e.label, e.id) ? showLabel(e.label) : undefined; };
const optOf = (j: Jia, today: string, trip: Record<string, Trip> = {}, h = homeNow(today), lock = false) => {
  const far = farOn(today), clash = clashOf(j, today), tai = (lock ? lockTai : taiOf)(j), name = meBirth(j) ? jiaNames(j)[meSide(j)] : '';
  const birth = meBirth(j), cal = calSx(), mind = mindOf(today), hobby = hobbyOf(today);
  // 从手机日历「小心的日子」点进来、正是那天的：首句先说这件（r24h-2）
  const heed = (d: string, hit: string) => {
    if (!cal || cal.d !== d) return '';
    if (cal.t.startsWith('今天立春')) return cal.t;
    const who = cal.big && CHONG(dayGz(d)[1]) === cal.z ? (cal.who !== '你' ? cal.who : hit) : '';
    return who && `今天冲${who}（属${ZODIAC.find((v) => v.zhi === cal.z)?.animal}），${cal.big}别排今天`;
  };
  return (x: DigestDay) => ({ ...((h) => (h ? { heed: h } : {}))(heed(x.d, clash(x))), ...(birth ? { plan: leadPlan(birth, x.d), young: isYoung(birth, x.d) } : {}), ...(hobby ? { hobby } : {}), mind: mind(x.d), mourn: mournYear(x.d), preg: h.preg?.(x.d), jot: isJot(dueOn(h, x.d)), hairFor: h.hairFor?.(x.d), fin: !!h.fin?.(x.d), sad: !!h.sad?.(x.d), quiet: !!h.mourn?.(x.d), yue: h.yue?.(x.d), shop: shopDay(h, x.d), far: far(x.d), who: clash(x), tai: tai(x.d), name, trip: trip[x.d]?.s, road: trip[x.d]?.road });
};

const bestText = (f: ForMe | undefined, days: ForMe[]) => { const b = f && slowTo(f, days.filter((x) => !busyOn(nowClock().day, x.date)) /* 明天动手术、考试的，不叫人把小事都放到明天（r10h-4） */)?.date; return b && b === plus(f.date, 1) ? '明天' /* N11f-5 */ : b && `${Number(b.slice(5, 7))}月${Number(b.slice(8))}日（周${'日一二三四五六'[new Date(`${b}T00:00:00Z`).getUTCDay()]}）`; };
/**
 * 往后每一天的话，提醒、小组件、手机日历、「这一周」都从这里取。四格多取六天：排在末尾那几天的「小事放哪天更顺」要看它后面的。
 * 四格没取到（断网、没填生日）的，从宜的事、小事说起。
 * lock：给锁屏、桌面、手机日历的，打开了「锁屏上不写怀孕的事」就不写胎神、待产这些。
 */
export async function myTalks(days: DigestDay[], lock = false): Promise<Talk[]> {
  if (!days.length) return [];
  const j = jiaNow(), today = nowClock().day, birth = meBirth(j);
  const { forMeDays } = await import('./forMe');
  const mine = new Map((birth ? await forMeDays(birth, days[0].d, days.length + 6, j, lock && !yunShown()).catch(() => []) : []).map((f) => [f.date, f]));
  const opt = optOf(j, today, await tripsOf(today, days.length), undefined, lock);
  return days.map((x) => { const f = mine.get(x.d); return talkOf(x, f && cellsOf(f), { ...opt(x), best: bestText(f, [...mine.values()]) }); });
}
/**
 * 第 36 到 90 天，只给桌面小组件（r31j-1：一个月没打开，桌面上就断了）。冲他的日子、忌日、怀着这些家里的事照说；sang：四十天以外的忌日、做七。
 * shortcut: 宜的事照通用的，没按坐向等再合看一遍（要多问十几次接口）；一打开 App，近的 35 天就按我家重排。
 */
export async function farTalks(sang: { name: string; date: string; sang: true }[]): Promise<{ days: DigestDay[]; talks: Talk[] }> {
  const all = await farDigest();
  if (!all.length) return { days: [], talks: [] };
  const j = jiaNow(), today = nowClock().day, clash = clashOf(j, today), hit = new Set(all.filter((x) => clash(x)).map((x) => x.d));
  const home = homeNow(today, sang);
  home.days = home.days.map((x) => (offLock(x.name, x.event) ? { ...x, name: HUSH } : x)); // 桌面上旁人看得见，和 myDigest(quiet) 一样
  home.noYun = !yunShown();
  const days = mineDays(all, (d) => (hit.has(d) ? '凶' : undefined), home), opt = optOf(j, today, {}, home, true);
  return { days, talks: days.map((x) => talkOf(x, undefined, opt(x))) };
}
/**
 * 某一天的那句话，今日页首句、「明天」那行、宿曜页、分享图都问它，和 myTalks 同一个 talkOf，所以同一天是同一句。
 * f：这天的四格，没填生日、断网没有；days：往后几天的，四件全缓的说小事放哪天更顺；wait：还在取，先给存着的那句，没有就先不说。
 */
/** calm：这句不拿「冲」打头（明天有定好的事的前一晚，r08-N3）。 */
export function talkOn(x: DigestDay, f?: ForMe, days: ForMe[] = [], wait = false, trip?: Record<string, Trip>, calm = false, j = jiaNow()): Talk | undefined {
  const t = talkOf(x, f && cellsOf(f), { ...optOf(j, nowClock().day, trip)(x), best: bestText(f, days), ...(calm ? { who: undefined } : {}) });
  if (f && !wait) return t;
  const tail = (k: string) => k.slice(k.indexOf('|'));
  return (meBirth(j) ? readTalks().find((v) => v.d === x.d && tail(v.key) === tail(t.key)) : undefined) ?? (wait ? undefined : t);
}
/** 今天这句、这四格已经在屏上了，记下；x 是同一天的料，大事怎样从它来。 */
export function keepTalk(t: Talk, x: DigestDay, f?: ForMe) {
  if (t.d === nowClock().day) saveTalks([...readTalks().filter((v) => v.d !== t.d), { ...t, said: saidShort(t, bigLeft(x)), ...(f ? { f: cellCode(f.items) } : {}) }], t.d);
}
/** 那天首页那四格上过屏的（记成 cellCode 四个数字）；没打开过、太久了的没有。 */
export const keptCells = (d: string): string | undefined => readTalks().find((t) => t.d === d)?.f;
/** 这几天（连着的，最多 35 天）首页头一句怎么说的，收短了。屏上出过的用存着的，没打开过的那天照同一套当场算；取不到的那天没有。 */
export async function saidOn(from: string, n: number): Promise<Record<string, string>> {
  const had = Object.fromEntries(readTalks().flatMap((t) => (t.said ? [[t.d, t.said]] : []))), all = Array.from({ length: n }, (_, i) => plus(from, i));
  if (all.every((d) => had[d])) return had;
  const days = await myDigest(false, (await Promise.all(all.map((d) => fetchLeaf(d)))).map(leafDay)), talks = await myTalks(days);
  return { ...Object.fromEntries(days.map((x, i) => [x.d, saidShort(talks[i], bigLeft(x))])), ...had };
}
/** 朋友点开的那一天，用发的人那件小事；存过自己东西的手机照自己的来。b：那天建除的字（「换一句」挑的是那四件里的，号接着往下排）。 */
export const sharedTip = (d: string, b = '') => { const m = /[?&]tp=(\d{1,2})(?:&|$)/.exec(location.hash); return m && location.hash.includes('off=') && location.hash.includes(d) ? [...DAY_TIP, ...jianTips(b), ...WEEK_TIP, ...YOUNG_TIP, ...HOME_TIP][Number(m[1])] : undefined; };
/**
 * 分享图、分享文字开头那句，头一样和首句同样的宜、同一件小事；怀孕、开店这些家里的事不带，发出去别人看得见。后面是「换一句」能换的（N13g-3）。
 * tp：发出去的链接带上那件小事是第几样，朋友点开先看到同一件（38d-3）；不是这一池里的，两边本来就一样，不带。
 */
export function shareSays(leaf: AlmanacLeafData, tiers: AlmanacLeafData['tiers']): { say: string; tp: string }[] {
  const x = mineDay(leaf, tiers, { days: [] }), mine = readTalks().find((t) => t.d === x.d)?.tip, had = sharedTip(x.d, x.b) ?? (Object.values(HOBBY_TIP).flat().some((v) => v.t === mine?.t) ? undefined /* 钓鱼那几句只说给他自己听 */ : mine) ?? talkOf(x, undefined).tip;
  const tip = had && homeTip(homeNow(nowClock().day), x.d, x.b ?? '', x.p) === x.p ? had : x.p, jian = jianTips(x.b ?? '');
  const all = [...DAY_TIP, ...jian, ...WEEK_TIP, ...YOUNG_TIP, ...HOME_TIP] /* 链接认第几样，只往后添 */, tp = (t: string) => { const i = t === x.p.t ? -1 : all.findIndex((v) => v.t === t); return i < 0 ? '' : String(i); };
  const main = { say: pubSay(x, tip), tp: tp(tip.t) };
  return nianOf(x) ? [main] : [main, ...[tip, ...jian].map((t) => ({ say: tipSay(t), tp: tp(t.t) }))].filter((v, i, xs) => xs.findIndex((w) => w.say === v.say) === i);
}
/** 朋友分享来的那天，把发的人那句跟在后面（TodayView）。 */
export const shareSay = (leaf: AlmanacLeafData, tiers: AlmanacLeafData['tiers']): string => shareSays(leaf, tiers)[0].say;
