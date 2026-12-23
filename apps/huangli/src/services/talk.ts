/**
 * 每天说什么（domain/talk.ts）要的资料：四格、家里的情况、说过的话。提醒、小组件、今日页头一句都从这里取。
 * 说过的记在本机 huangli.talk.v1（能重算，不带走）：重开 App 重排时认得前些天响过什么。
 */
import { nowClock, ymd } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import type { ForMe } from '../domain/forMe';
import { taishenTop } from '../domain/taishen';
import { AGAIN_DAYS, cellsOf, daysTo, pickLead, talksOf, type Cell, type Lead, type Talk } from '../domain/talk';
import { homeNow } from './digest';
import { driveSays, readDrive } from './drive';
import { chongFamily, expecting, jiaNames, leadBirth, loadStore, meBirth, meSide, wifeLead, type Jia } from './jia';
import { comingDates, lastEvent } from './picked';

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

/** 常开车出远门的：点过出行、近三个月或往后定过出远门（回老家）。只给跑长途避开的钟点，不说远门改天（03-B、03-I）。 */
export const farDriver = (today: string) => readDrive().on ?? (lastEvent() === 'chuxing' || comingDates(shift(today, -90)).some((x) => x.event === 'chuxing'));
/** 家有孕妇的，这天胎神在哪（和今日页同一句）；没有给空。 */
export const taiOf = (j: Jia) => (d: string) => (expecting(j, d) ? taishenTop(d) : '');
/** 这天冲主事的人（大事听他的）或拿手机的本人时，怎么称呼。 */
export function clashOf(j: Jia, today: string) {
  if (!leadBirth(j)) return () => '';
  const names = jiaNames(j), who = [names[wifeLead(j) || (!j.birth && !j.single) ? 1 : 0], names[meSide(j)]];
  return (d: Pick<DigestDay, 'c' | 'g'>) => { const hit = chongFamily(j, d.c, today, d.g); return who.find((n) => hit.some((x) => x.name === n)) ?? ''; };
}
const optOf = (j: Jia, today: string, trip: Record<string, string> = {}) => {
  const h = homeNow(today), far = farDriver(today), clash = clashOf(j, today), tai = taiOf(j), name = meBirth(j) ? jiaNames(j)[meSide(j)] : '';
  return (x: DigestDay) => ({ preg: h.preg?.(x.d), yue: h.yue?.(x.d), far, who: clash(x), tai: tai(x.d), name, trip: trip[x.d] });
};

/**
 * 往后每一天的话。daily 每天几点响：已经响过的那天照原话，不重挑；没开的，小组件只要头 8 天的四格（和今日页同一次取的）。
 * 四格没取到（断网、没填生日）的，从宜的事、小事说起。
 */
export async function myTalks(days: DigestDay[], daily?: string): Promise<Talk[]> {
  if (!days.length) return [];
  const j = jiaNow(), now = new Date(), today = ymd(now), birth = meBirth(j);
  const { forMeDays } = await import('./forMe');
  const mine = birth ? await forMeDays(birth, days[0].d, daily ? days.length : Math.min(8, days.length), j).then((xs) => new Map(xs.map((f) => [f.date, cellsOf(f)])), () => new Map<string, Cell[]>()) : new Map<string, Cell[]>();
  const rung = !!daily && `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` >= daily;
  // 早上响的说今天，晚上响的说明天；没开提醒的，今天的已经在首句、小组件上了
  const till = daily && daily >= '18:00' ? shift(today, rung ? 1 : 0) : daily && !rung ? shift(today, -1) : today;
  // 常跑车、没说固定周几的，天天先说出远门行不行；说了周几的，那几天另有「今天出车」那条（domain/remind.ts）
  const car = readDrive(), trip = car.on && !car.wd ? await driveSays(today, days.map((x) => x.d).slice(0, 16)) : {};
  return talksOf(days, readTalks().filter((t) => t.d <= till), (d) => mine.get(d), optOf(j, today, trip));
}
/** 今日页头一句：这天拿四格里哪一格打头，和提醒、小组件同一格；挑不出（都照常、冲自己）给 undefined。没有提醒的（网页）当场挑，记下，明天不挑同一格。 */
export function leadOn(f: ForMe): Lead | undefined {
  if (f.chong) return undefined;
  const cells = cellsOf(f), key = `${cells.map((c) => c.word[0]).join('')}|`, today = nowClock().day;
  const all = readTalks(), was = all.find((t) => t.d === f.date && t.key.startsWith(key));
  const h = homeNow(today);
  if (was) return pickLead(f.date, cells.filter((c) => c.k === was.k), [], { yue: h.yue?.(f.date) });
  const lead = pickLead(f.date, cells, all.filter((t) => t.d < f.date), { preg: h.preg?.(f.date), yue: h.yue?.(f.date), far: farDriver(today) });
  if (f.date === today) saveTalks([...all.filter((t) => t.d !== today), { d: today, ...(lead ? { k: lead.k, ...(lead.slow ? { slow: true as const } : {}) } : {}), s: lead ? [lead.say] : [], say: '', brief: '', t: '', key }], today);
  return lead;
}
