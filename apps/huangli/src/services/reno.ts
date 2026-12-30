/**
 * 装修那条线（N24g-1）：水电 → 量门和橱柜 → 墙面瓷砖 → 装门 → 安灶 → 保洁 → 搬家，哪步大约哪天。首页点开、「我的」、提醒、「接下来」、搬家从哪天挑都从这里取。
 * 日子按工期估：过年停工不算天数，自己定好的几件不动、别的让开它，哪步改了日子后面跟着挪。
 */
import { nianOff, type EventId } from '../domain/almanacShared';
import { forShop, sameShop, shopOf } from '../domain/countdown';
import { gap, plus } from '../domain/familyDays';
import { nextSpring } from '../domain/nearBest';
import { putFollow, readFollow } from './follow';
import { answerOf, eventState, putAsk,  setAnswer } from './homeLine';
import { loadStore, placeFrom, readPlace } from './jia';
import { comingDates, keepDates, readKept, sameHouse, type Coming } from './picked';
import { workDays } from './workDays';
export { WORK, workDays } from './workDays';
export const setWorkDays = (n: number) => putAsk('工期', String(n));
export const workText = (n: number) => (n === 180 ? '半年' : `${'一两三四'[n / 30 - 1]}个月`);

/** 过年停工：[哪天起停, 哪天复工]，腊月廿三到正月十五。shortcut: 一律从初一前八天算，腊月只有 29 天的早停一天。 */
const rest = (d: string): [string, string] => { const s = nianOff() /* 人在国外，师傅过年不停工 */ && nextSpring(d, 1); return s ? [plus(s, -8), plus(s, 15)] : ['9999-12-31', '9999-12-31']; };
/** 从 from 起干 n 天活是哪天。 */
export function addWork(from: string, n: number): string {
  const [stop, back] = rest(from), left = gap(stop, from);
  return left <= 0 ? addWork(back, n) : n < left ? plus(from, n) : addWork(back, n - left);
}
/** from 到 to 有几天在干活。 */
export function workGap(to: string, from: string): number {
  const [stop, back] = rest(from);
  return to <= from ? 0 : from >= stop ? workGap(to, back) : to <= stop ? gap(to, from) : gap(stop, from) + workGap(to, back);
}

/** 名字（也是存改过日子的键）、占工期几成、办完了怎么说、说的是哪样、要看什么、前一晚说的那件事。 */
const STEPS: [string, number, string, string, string, string][] = [
  ['水电验收', 0.25, '验过了', '水电', '水管打压、开关插座逐个试，封墙前把管线拍下来。', '验水电'],
  ['量门和橱柜', 0.45, '量好了', '门和橱柜', '门和橱柜先约人上门量，做好多半还要三四周。', '量门和橱柜'],
  ['墙面瓷砖验收', 0.7, '验过了', '墙面瓷砖', '刷漆前看一遍：墙平不平，砖有没有空响。', '看墙面和瓷砖'],
  ['约保洁清垃圾', 0.92, '约好了', '保洁', '柜子装完再打扫。', '约保洁、清垃圾'],
];
export interface RenoStep {
  name: string; date: string;
  /** 工地上的那四步才有：存改过日子的键 */ key?: string; note?: string; /** 那天首页大字后半句，照眼下的事定的 */ tip?: string; eve?: string; act?: string; it?: string; done?: true; /** 日子是估的 */ est?: true;
  /** 另挑日子的（装门、安灶、搬家）：定了的去看那天，没定的从大约那天起挑 */ hash?: string; set?: true; /** 自己定的那天，照前面排下来赶不上了 */ late?: true;
}
/** 装的是店面、办公室：不安灶、不搬家，后面是开业。 */
export const renoShop = (name: string): boolean => { const s = loadStore(), j = s.sets[s.cur] ?? {}; return /店|铺|办公|公司/.test(name) || !!j.places?.find((p) => p.name === placeFrom(readPlace(), j, 'zhuangxiu'))?.shop; };

function plan(x: { name: string; date: string }): { steps: RenoStep[]; end: string } {
  const n = workDays(), shop = renoShop(x.name), dian = shopOf(x.name), own = readFollow(), D = (d: string) => workGap(d, x.date);
  // 刚开工就换的入户门、先搬出去住的，不是这条线后头的那几件
  const pick = (e: EventId) => comingDates(x.date).find((v) => v.event === e && sameShop(x.name, v.name) && sameHouse({ event: 'zhuangxiu', date: x.date }, v) && answerOf(v) !== 'moved' && D(v.date) >= 0.25 * n);
  const door = pick('anmen'), stove = shop ? undefined : pick('anzao'), move = pick(shop ? 'kaiye' : 'banjia');
  const mid = [door, stove].flatMap((v) => (v ? [D(v.date)] : []));
  // 自己定得早的，前面几步按比例往前收
  const k = Math.min(1, move ? (D(move.date) - 3) / (0.92 * n) : 1), k3 = Math.min(k, ...mid.map((d) => (d - 1) / (0.7 * n)));
  const go2 = shop ? '开业' : '搬家', tip = !move ? `${go2}哪天也该挑了` : shop ? '柜子装完再打扫' : '搬家的车也可以先问价'; // 约保洁那天：最后那步没挑的先催这个
  let slip = 0; // 前面拖了（提前了）几天，后面跟着挪
  const site = STEPS.flatMap(([name, f, act, it, note, eve]): RenoStep[] => {
    const key = `${name}|${x.date}`, v = own[key];
    if (v === 'x') return [];
    const at = Math.round(f < 0.9 ? f * k3 * n : Math.min(Math.max(f * k * n, ...mid.map((d) => d + 1)), move ? D(move.date) - 1 : Infinity));
    if (v) slip = D(v) - at;
    const date = v ?? addWork(x.date, Math.max(1, at + slip));
    return [{ name, date, key, act, it, eve, ...(name === STEPS[3][0] ? { tip, note: note.includes(tip) ? note : note.replace('。', `，${tip}。`) } : { note: f === 0.45 && rest(date)[0] < plus(date, 28) ? note.replace('。', '，碰上过年还要更久。') : note }), ...(v ? {} : { est: true as const }), ...(answerOf({ name, date }) ? { done: true as const } : {}) }];
  });
  const clean = site.find((s) => s.name === STEPS[3][0]), before = site.filter((s) => s !== clean && !s.done).at(-1)?.date ?? '';
  // 搬家（开业）自己定得比估的早：前面几步已经跟着往前收了，「弄完」也以定的那天为准——不然选日子把那天以前的日子都当「还轮不到」，连定好的那天都不标等级
  const end = ((e) => (move && move.date < e ? move.date : e))(addWork(x.date, Math.max(n + slip, clean ? D(clean.date) + 3 : 0)));
  const to = (e: EventId, from: string) => (e === 'kaiye' ? forShop(go(e, from), dian) : go(e, from));
  const other = (name: string, e: EventId, v: Coming | undefined, at: string, wall: string): RenoStep => (v ? { name, date: v.date, hash: v.hash, set: true, ...(wall >= v.date ? { late: true as const, hash: to(e, wall) } : {}) } : { name, date: at, hash: to(e, at) });
  const mid1 = other('装门', 'anmen', door, addWork(x.date, Math.round(Math.max(0.75 * k3 * n, 0) + slip)), before);
  const mid2 = shop ? [] : [other('安灶', 'anzao', stove, addWork(x.date, Math.round(Math.max(0.85 * k * n, ...(door ? [D(door.date) + 1] : [])) + slip)), before)];
  return { steps: [...site.filter((s) => s !== clean), ...[mid1, ...mid2].sort((a, b) => a.date.localeCompare(b.date)), ...(clean ? [clean] : []), other(go2, shop ? 'kaiye' : 'banjia', move, end, clean && !clean.done ? clean.date : before)], end };
}
const go = (e: EventId, from: string) => `#/pick?e=${e}&m=${from.slice(0, 7)}&af=${from}${e === 'anmen' ? `&n=${encodeURIComponent('装门')}` : ''}`;
export const renoLine = (x: { name: string; date: string }): RenoStep[] => plan(x).steps;
/** 估的日子怎么来的，只在还有估的那几步时说。 */
export const renoGuess = (x: { name: string; date: string }): string => `按${workText(workDays())}工期估的${rest(x.date)[0] < plan(x).end ? '，过年停工不算' : ''}，哪天跟工长对一下，不对就改日子。`;
/** 装修开工（或定了哪天开工）的，搬家、安床从全弄完那天算起：首页常看、「接着看」、选日子同一处（N24-A）。装的是别处的不算；定了婚礼的，婚床照婚礼前那几天挑。 */
export const moveFrom = (today: string, e: EventId = 'banjia'): string => (e === 'anchuang' && comingDates(today).some((x) => x.event === 'jiaqu' && x.name !== '领证') ? '' : ((s) => (s.next ?? s.last ? plan({ name: s.name ?? '', date: (s.next ?? s.last)! }).end : ''))(eventState('zhuangxiu', today, (x) => sameHouse(x, { event: e }))));
/** 装修哪天弄完。 */
export const renoEnd = (x: { name: string; date: string }): string => plan(x).end;
/** 正在装的那一处：一直留到搬家（开业）那天；那天还没挑的，留到估的日子后一个月，点了「不用挑了」就收。 */
export const renoNow = (today: string): Coming | undefined => comingDates(plus(today, -400)).filter((x) => x.event === 'zhuangxiu' && answerOf(x) !== 'moved' && ((l) => (l.set ? l.date >= today : readFollow()[`${l.name}|${x.date}`] !== 'x' && today <= plus(l.date, 30)))(renoLine(x).at(-1)!)).pop();
/** 工地上的都办完了，搬家（开业）还没挑：给那一步和最后办完的是哪天。保洁一约好整条线就收走，正好断在最该挑日子的时候。 */
export function renoLeft(x: { name: string; date: string }): { step: RenoStep; since: string } | undefined {
  const xs = renoLine(x), site = xs.filter((s) => s.key), step = xs.at(-1)!;
  return site.length && site.every((s) => s.done) && !step.set ? { step, since: site.at(-1)!.date } : undefined;
}
/** 「不用挑了」：不搬的（自己住着翻新）、已经搬了的，这条线收起来。 */
export const renoStop = (x: { name: string; date: string }): boolean => putFollow(`${renoLine(x).at(-1)!.name}|${x.date}`, 'x');

const notIn = (s: RenoStep) => (readKept().zhuangxiu ?? []).filter((k) => k.name !== s.name || k.date !== s.date);
/** 改到哪天；点错了「验过了」的，改个日子就又排上了。 */
export const renoMove = (s: RenoStep, on: string): boolean => putFollow(s.key!, on) && (!s.done || keepDates('zhuangxiu', notIn(s)));
/** 「验过了」：过了才点的算原来那天。记进「办过的事」，后面照这天往后排。 */
export function renoDone(s: RenoStep, today: string): boolean {
  const date = s.date < today ? s.date : today;
  return keepDates('zhuangxiu', [...notIn(s), { name: s.name, date, hash: `#/today?d=${date}` }]) && setAnswer({ name: s.name, date }, 'seen') && putFollow(s.key!, date);
}
/** 「拖了一周」：碰上过年的挪到复工以后。 */
export const renoLater = (s: RenoStep, today: string): boolean => putFollow(s.key!, ((d) => (d > today ? d : addWork(today, 7)))(addWork(s.date, 7)));
