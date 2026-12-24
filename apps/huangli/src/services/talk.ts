/**
 * 每天说什么（domain/talk.ts）要的资料：四格、家里的情况、说过的话。提醒、小组件、今日页头一句都从这里取。
 * 说过的记在本机 huangli.talk.v1（能重算，不带走）：重开 App 重排时认得前些天响过什么。
 */
import { nowClock, ymd, type AlmanacLeafData } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { slowTo, type ForMe } from '../domain/forMe';
import type { Trip } from '../domain/drive';
import { taishenTop } from '../domain/taishen';
import { AGAIN_DAYS, DAY_TIP, cellsOf, daysTo, nianOf, pubSay, talkOf, talksOf, tipSay, type Talk } from '../domain/talk';
import { jianTips } from '../domain/dayTip';
import { homeTip, shopDay } from '../domain/homeSay';
import { homeNow, mineDay } from './digest';
import { driveDays, driveSays, readDrive } from './drive';
import { chongFamily, expecting, jiaNames, leadBirth, loadStore, meBirth, meSide, wifeLead, type Jia } from './jia';
import { plus } from '../domain/familyDays';
import { mournYear } from './family';
import { comingDates } from './picked';

const TALK = 'huangli.talk.v1';
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const jiaNow = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

export function readTalks(): Talk[] {
  try {
    const xs: unknown = JSON.parse(localStorage.getItem(TALK) ?? '[]');
    return Array.isArray(xs) ? xs.filter((x): x is Talk => /^\d{4}-\d{2}-\d{2}$/.test(x?.d) && Array.isArray(x.s) && typeof x.key === 'string') : [];
  } catch { return []; }
}
/** 只留查重用得上的那些天。 */
export function saveTalks(xs: Talk[], today: string) {
  try { localStorage.setItem(TALK, JSON.stringify(xs.filter((x) => daysTo(today, x.d) <= AGAIN_DAYS))); } catch { /* 记不下：这次照排，下次可能重一句 */ }
}

/** 哪几天要说出远门的事：说了常跑车的天天说；没说的只在定好走的那天说，前后几天不说（票都定了还听「不好走，改 23 日」，r35-A、r35-E），光看过、没定的不说（r25-A1、r27-C2）。 */
export const farOn = (today: string): ((d: string) => boolean) => {
  const { on: car, far } = readDrive(), on = car || far ? true : car, ts = on === undefined ? comingDates(today).filter((x) => x.event === 'chuxing').map((x) => x.date) : [];
  return on !== undefined ? () => on : (d) => ts.includes(d);
};
/** 家有孕妇的，这天胎神在哪（和今日页同一句）；没有给空。 */
export const taiOf = (j: Jia) => (d: string) => (expecting(j, d) ? taishenTop(d) : '');
/** 这天冲主事的人（大事听他的）或拿手机的本人时，怎么称呼。 */
export function clashOf(j: Jia, today: string) {
  if (!leadBirth(j)) return () => '';
  const names = jiaNames(j), who = [names[wifeLead(j) || (!j.birth && !j.single) ? 1 : 0], names[meSide(j)]];
  return (d: Pick<DigestDay, 'c' | 'g'>) => { const hit = chongFamily(j, d.c, today, d.g); return who.find((n) => hit.some((x) => x.name === n)) ?? ''; };
}
/** 常出门的，这些天各说哪一句：说了每周几跑的就那几天，没说的天天说。和提醒「今天出车」同一句。怀着的、坐月子的不拿出门说事。 */
export const tripsOf = (today: string, n = 16): Promise<Record<string, Trip>> => {
  const car = readDrive();
  const far = farOn(today), all = car.wd ? driveDays(today) : Array.from({ length: n }, (_, i) => shift(today, i)).filter(far);
  return all.length && !((j) => expecting(j, today) || (j.kids ?? []).some((k) => k.birth <= today && daysTo(today, k.birth) < 42))(jiaNow()) ? driveSays(today, all, n) : Promise.resolve({});
};
const optOf = (j: Jia, today: string, trip: Record<string, Trip> = {}) => {
  const h = homeNow(today), far = farOn(today), set = comingDates(today).some((v) => v.event === 'chuxing'), clash = clashOf(j, today), tai = taiOf(j), name = meBirth(j) ? jiaNames(j)[meSide(j)] : '';
  return (x: DigestDay) => ({ mourn: mournYear(x.d), preg: h.preg?.(x.d), fin: !!h.fin?.(x.d), yue: h.yue?.(x.d), shop: shopDay(h, x.d), far: far(x.d), who: clash(x), tai: tai(x.d), name, trip: trip[x.d]?.s, road: trip[x.d]?.road, next: set ? undefined : trip[x.d]?.next, soon: trip[x.d]?.soon }); // 已经定了哪天走的，不劝他改天
};

const bestText = (f: ForMe | undefined, days: ForMe[]) => { const b = f && slowTo(f, days)?.date; return b && b === plus(f.date, 1) ? '明天' /* N11f-5 */ : b && `${Number(b.slice(5, 7))}月${Number(b.slice(8))}日（周${'日一二三四五六'[new Date(`${b}T00:00:00Z`).getUTCDay()]}）`; };
/**
 * 往后每一天的话。daily 每天几点响：已经响过的那天照原话，不重挑；没开的，小组件只要头 8 天的四格（和今日页同一次取的）。
 * 四格没取到（断网、没填生日）的，从宜的事、小事说起。
 */
export async function myTalks(days: DigestDay[], daily?: string): Promise<Talk[]> {
  if (!days.length) return [];
  const j = jiaNow(), now = new Date(), today = ymd(now), birth = meBirth(j);
  const { forMeDays } = await import('./forMe');
  const mine = birth ? await forMeDays(birth, days[0].d, daily ? days.length : Math.min(8, days.length), j).then((xs) => new Map(xs.map((f) => [f.date, f])), () => new Map<string, ForMe>()) : new Map<string, ForMe>();
  const rung = !!daily && `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` >= daily;
  // 早上响的说今天，晚上响的说明天；没开提醒的，今天的已经在首句、小组件上了
  const till = daily && daily >= '18:00' ? shift(today, rung ? 1 : 0) : daily && !rung ? shift(today, -1) : today;
  return talksOf(days, readTalks().filter((t) => t.d <= till), (d) => { const f = mine.get(d); return f && cellsOf(f); }, ((opt) => (x: DigestDay) => ({ ...opt(x), best: bestText(mine.get(x.d), [...mine.values()]) }))(optOf(j, today, await tripsOf(today, daily ? days.length : 16))));
}
/**
 * 某一天的那句话，今日页首句、「明天」那行、宿曜页、分享图都问它（提醒、小组件是 myTalks 一次排 35 天，同一个 talkOf）。
 * 排过、响过的照原话；没有的当场挑，看的是今天就记下，明天不挑同一格。f：这天的四格，没填生日、断网没有；days：往后几天的，四件全缓的说小事放哪天更顺；wait：还在取，只给记着的那句，没有就先不说。
 */
export function talkOn(x: DigestDay, f?: ForMe, days: ForMe[] = [], wait = false, trip?: Record<string, Trip>): Talk | undefined {
  const j = jiaNow(), today = nowClock().day, all = readTalks().filter((t) => t.say);
  const t = talkOf(x, f && cellsOf(f), all.filter((v) => v.d < x.d), { ...optOf(j, today, trip)(x), best: bestText(f, days) });
  const tail = (k: string) => k.slice(k.indexOf('|'));
  const was = all.find((v) => v.d === x.d && (v.key === t.key || (!f && !!meBirth(j) && tail(v.key) === tail(t.key))));
  return was ?? (wait ? undefined : t);
}
/** 今天这句已经在屏上了，记下。 */
export function keepTalk(t: Talk) {
  const all = readTalks();
  if (t.d === nowClock().day && !all.some((v) => v.d === t.d && v.say && v.key === t.key)) saveTalks([...all.filter((v) => v.d !== t.d), t], t.d);
}
/** 朋友点开的那一天，用发的人那件小事；存过自己东西的手机照自己的来。b：那天建除的字（「换一句」挑的是那四件里的，号接着往下排）。 */
export const sharedTip = (d: string, b = '') => { const m = /[?&]tp=(\d{1,2})(?:&|$)/.exec(location.hash); return m && location.hash.includes('off=') && location.hash.includes(d) ? [...DAY_TIP, ...jianTips(b)][Number(m[1])] : undefined; };
/**
 * 分享图、分享文字开头那句，头一样和首句同样的宜、同一件小事；怀孕、开店这些家里的事不带，发出去别人看得见。后面是「换一句」能换的（N13g-3）。
 * tp：发出去的链接带上那件小事是第几样，朋友点开先看到同一件（38d-3）；不是这一池里的，两边本来就一样，不带。
 */
export function shareSays(leaf: AlmanacLeafData, tiers: AlmanacLeafData['tiers']): { say: string; tp: string }[] {
  const x = mineDay(leaf, tiers, { days: [] }), had = sharedTip(x.d, x.b) ?? readTalks().find((t) => t.d === x.d)?.tip;
  const tip = had && homeTip(homeNow(nowClock().day), x.d, x.b ?? '', x.p) === x.p ? had : x.p, jian = jianTips(x.b ?? '');
  const all = [...DAY_TIP, ...jian], tp = (t: string) => { const i = t === x.p.t ? -1 : all.findIndex((v) => v.t === t); return i < 0 ? '' : String(i); };
  const main = { say: pubSay(x, tip), tp: tp(tip.t) };
  return nianOf(x) ? [main] : [main, ...[tip, ...jian].map((t) => ({ say: tipSay(t), tp: tp(t.t) }))].filter((v, i, xs) => xs.findIndex((w) => w.say === v.say) === i);
}
/** 朋友分享来的那天，把发的人那句跟在后面（TodayView）。 */
export const shareSay = (leaf: AlmanacLeafData, tiers: AlmanacLeafData['tiers']): string => shareSays(leaf, tiers)[0].say;
