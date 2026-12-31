/**
 * 有先后的一串事（34j-1：开业定了 1月11日，装修还推 1月14日）：开店是签约、装修、开业，安家是买房、装修、搬家，结婚是订婚、过大礼、婚礼。
 * 挑其中一件，只给前一件之后、后一件之前的。选日子、首页「接着看」、「我的」那家店都从这里问，各处同一个头尾。
 */
import { dayName, sameShop } from '../domain/countdown';
import { nowClock, type EventId } from '../domain/almanacShared';
import { dayOf, gap, plus, yearOf } from '../domain/familyDays';
import { fetchOften, type OftenItem } from './api';
import { answerOf } from './answers';
import { comingDates, dianOf as shopIn, openDates, sameHouse, type Coming } from './picked';
import { renoEnd, renoShop } from './reno';
import { kidMarks } from './jia';

type Thing = { name: string; event?: EventId };
/** 在哪一串里、排第几。只写「签约」的不知道签的是什么，不算。 */
const placeOf = ({ name: n, event: e }: Thing): [line: string, no: number][] =>
  e === 'dinghun' ? [['婚', /^(订婚|定亲|文定|提亲)/.test(n) ? 1 : 2]]
  : e === 'jiaqu' ? (n === '领证' ? [['证', 1]] : [['婚', 3], ['证', 2]])
  : e === 'xiezhen' ? (/婚/.test(n) ? [['证', 1]] : [])
  : e === 'qiyue' ? (!/签(约|合同|租约)$/.test(n) ? [] : shopIn(n) ? [['店', 1]] : /房|租/.test(n) ? [['家', 1]] : [])
  : e === 'maifang' ? [['家', 1]] : e === 'dongtu' ? [['家', 2]] : e === 'dingsang' ? [['家', 2.3]] : e === 'zhuqiang' ? [['家', 2.7]] : e === 'xietu' ? [['家', 5.5]] /* 盲审四 v05m-4 */ : e === 'shuzhu' ? [['家', 2.5]] : e === 'shangliang' ? [['家', 3]] : e === 'gaiwu' ? [['家', 3.5]]
  : e === 'zhuangxiu' ? [shopIn(n) || renoShop(n) ? ['店', 2] : ['家', 4]]
  : e === 'anmen' ? [shopIn(n) ? ['店', 3] : ['家', 5]] : e === 'anzao' ? [['家', 5]]
  : e === 'kaiye' ? (/开工|收工|年后|复工/.test(n) ? [] : [['店', 4]])
  : e === 'rulian' ? [['丧', 1]] : e === 'chengfu' ? [['丧', 2]] : e === 'chubin' ? [['丧', 3]] : e === 'anzang' || e === 'fuzang' ? [['丧', 4]] : e === 'chuling' ? [['丧', 6]] /* 盲审六 x51m-1 */
  : e === 'banjia' ? [['家', 6]] : e === 'yanke' && /暖房|乔迁/.test(n) ? [['家', 7]] : [];

export interface Order { /** 前面定了的每一件：翻到上梁以前、动工以后的月份，照动工那天起（盲审六 x05m-2） */ los?: { x: Coming; from: string }[]; /** 前一件，和从哪天起能办 */ lo?: { x: Coming; from: string }; /** 后一件，和最晚哪天 */ hi?: { x: Coming; to: string } }
export function orderOf(event: EventId, word: string, shop: string, today: string): Order {
  const me: Thing = { event, name: shop ? `${shop}${dayName(event, word)}` : word || dayName(event, '') }, out: Order = {};
  for (const [line, no] of placeOf(me)) {
    const xs = comingDates(plus(today, -200)).flatMap((x) => (x.guest || !x.event || answerOf(x) === 'moved' ? [] : placeOf(x).filter(([l]) => l === line).map(([, n]) => ({ x, n })))).filter(({ x }) => sameShop(me.name, x.name) && sameHouse(x, { event }));
    if (!shopIn(me.name) && new Set(xs.map(({ x }) => shopIn(x.name)).filter(Boolean)).size > 1) continue; // 几家店都在办，没说是哪家
    for (const { x, n } of xs) {
      // 装修是一段日子：开业、搬家等它弄完，装门、安灶在当中
      const from = x.event === 'zhuangxiu' && /^(kaiye|banjia)$/.test(event) ? renoEnd(x) : line === '丧' ? x.date : plus(x.date, 1), to = (no === 5 && line === '家') || line === '丧' ? x.date : plus(x.date, -1); // 安灶、装门多有搬进去当天办的；出殡、下葬多在同一天
      if (n < no && from > today) { (out.los ??= []).push({ x, from }); if (from > (out.lo?.from ?? '')) out.lo = { x, from }; }
      if (n > no && x.date >= today && !answerOf(x) && to < (out.hi?.to ?? '9')) out.hi = { x, to };
    }
  }
  return out;
}
/** 换了日子以后落到它后面去的那几件：本该在前头的订婚、过大礼、动土、签约，婚礼前铺的床（盲审四 v03m-1）。先办婚礼后领证的多，不说。 */
export const lateNow = (me: Thing & { date: string }, today: string): Coming[] => openDates(today).filter((x) => x.event && !x.guest && x.date > me.date && (x.event !== me.event || x.event === 'dinghun' /* 订婚、过大礼同一个事项、两步（盲审五 w04f-3） */) && sameShop(me.name, x.name) && sameHouse(x, me)
  && ((me.event === 'jiaqu' && me.name !== '领证' && x.event === 'anchuang') || placeOf(me).some(([l, n]) => l !== '证' && Math.floor(n) !== 5 && placeOf(x).some(([l2, n2]) => l2 === l && n2 < n && n2 !== 5))));
/** 反过来：换到后面去了，本该在后头的那件（搬家）还留在前面（盲审六 x05m-6）。 */
export const earlyNow = (me: Thing & { date: string }, today: string): Coming[] => openDates(today).filter((x) => !!x.event && x.date < me.date && lateNow({ name: x.name, event: x.event, date: x.date }, today).some((y) => y.event === me.event && y.date === me.date));
/** 安床是跟着这次搬家的：前后一个月以内才算（盲审七 y43m-2：婚嫁单里 5 月的安床，写在 1 月搬家的卡上）。 */
export const nearMove = (move: string, bed: string): boolean => Math.abs(gap(bed, move)) <= 30;
const bedForMove = (y: Coming, bed: string) => (y.event ?? y.sheet) === 'banjia' && nearMove(y.date, bed);
/** 婚期往后改了，婚床还在一个月以前：和选日子「婚礼前一个月里」（ahead.ts bedSpan）同一条线（盲审七 y03m-7）。me 是婚礼或那张床。 */
export const farBed = (me: Thing & { date: string }, today: string): Coming | undefined => {
  if (!(me.event === 'jiaqu' && me.name !== '领证') && me.event !== 'anchuang') return;
  const xs = openDates(today), wed = xs.find((x) => x.event === 'jiaqu' && x.name !== '领证');
  return wed && (me.event === 'anchuang' || me.date === wed.date) ? xs.find((x) => x.event === 'anchuang' && x.date < plus(wed.date, -30) && !comingDates('').some((y) => bedForMove(y, x.date)) && (me.event !== 'anchuang' || x.date === me.date)) : undefined;
};
export const FAR_BED = '婚礼还早，老讲究是婚礼前几天才安。';
/** 满月酒、百日宴定好以后，生日才填、改了：酒排到满月前头去了（盲审七 y12f-3）。births 是家里孩子的生日。 */
export function wineEarly(x: { event?: EventId; date: string }, births: string[]): string {
  if (x.event !== 'manyue' && x.event !== 'bairi') return '';
  const born = births.filter((b) => gap(x.date, b) > -30 && gap(x.date, b) < 200).sort().at(-1); if (!born) return '';
  const on = kidMarks(born)[x.event === 'manyue' ? 0 : 1][1];
  return x.date < on ? `宝宝${dayOf(on, nowClock().day)}才满${x.event === 'manyue' ? '月' : '百日'}，酒早了 ${gap(on, x.date)} 天。` : '';
}
/** 上面那件怎么说：定好的卡、「我的」同一句。 */
export const behindSay = (me: Pick<Coming, 'name'> & { date?: string }, x: Coming, today: string): string => `${x.name}还定在${dayOf(x.date, today)}，排到${me.name}${me.date && x.date < me.date ? '前面' : '后面'}了。`;
/** 「旺角店开业」在这家店里只叫「开业」。 */
export const inShop = (name: string): string => name.slice(shopIn(name).length);
/** 夹在中间的不到三星期，数一数还剩哪几天能办（凶的、没有钟点的不算）；太长的不数，给空。 */
export async function leftDaysIn(from: string, to: string, item: OftenItem, ok: (d: string) => boolean): Promise<string[] | null> {
  const n = gap(to, from) + 1;
  if (n > 24) return null;
  const parts = await Promise.all(Array.from({ length: Math.ceil(Math.max(0, n) / 8) }, (_, i) => fetchOften(plus(from, i * 8), Math.min(8, n - i * 8), [item])));
  return parts.flatMap((x) => x.days).filter((d) => !/凶/.test(d.tiers[0]!.tier) && !d.tiers[0]!.none && ok(d.date)).map((d) => d.date);
}
const day = (d: string) => `${yearOf(d, nowClock().day)}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 选日子页上那一句：前后各是哪天，中间只剩一两天的只写到「只有」，一天也没有的说改哪件。days 没数的（还在问、太长）不说几天。 */
export function orderSay({ lo, hi }: Order, days?: string[] | null): string {
  if (!hi) return lo ? (lo.x.event === 'zhuangxiu' && lo.from > plus(lo.x.date, 1) ? `${inShop(lo.x.name)} ${day(lo.x.date)}开工，从弄完的${day(lo.from)}列起。` : `${inShop(lo.x.name)}定在${day(lo.x.date)}，从${lo.from === lo.x.date ? '那天' : day(lo.from)}列起。`) : '';
  const at = `${day(hi.x.date)}${inShop(hi.x.name)}`;
  if (days && !days.length) return `${at}，那以前没有能办的日子了。`;
  if (days && days.length < 4) return `${at}前只有 `; // 哪几天接在后面，点得开
  return lo ? `${inShop(lo.x.name)} ${day(lo.x.date)}、${inShop(hi.x.name)} ${day(hi.x.date)}都定了，这里只给中间的。` : `${inShop(hi.x.name)}定在${day(hi.x.date)}，${hi.to === hi.x.date ? '这里只给到那天为止的' : '这里只给那以前的'}。`;
}
