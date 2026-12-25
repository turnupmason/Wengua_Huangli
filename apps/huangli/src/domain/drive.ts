/**
 * 常跑车的人（跑车、网约车、导游；N12-2、N12-3、N12-6）：出车那天早上先说今天出远门行不行，再说避开几点。
 * 等级是选日子「出行」那一个（services/drive.ts 取），避开的钟点是每天一句那一份（DigestDay.v），这里只写成话，不另算。
 */
import { dayNo } from './dayTip';

const week = (d: string) => Math.floor((dayNo(d) + 3) / 7); // 周一起
/** 三种说法配七样叮嘱，各轮各的：天天跑车的，二十天里也不听同一句。 */
const ROAD = ['路上慢一点', '出门前看眼路况', '证件再看一眼', '充电线带上', '早点动身，不用赶', '出门前看眼天气', '到了报个平安'];
/** 出远门的等级写成一句；不宜的整句一周只说一回（full），别的那几趟说得轻一点，照样听得出不算好走（N12-F）。没取到等级给空。car：常跑车的；别的人只在好走的日子说这半句，后面接钟点（r03g-1：天天一睁眼就是不宜）。 */
export function tripSay(tier: string | undefined, d: string, full = true, car = true): string {
  const say = (xs: string[]) => `${xs[dayNo(d) % 3]}，${ROAD[dayNo(d) % 7]}`, turn = (xs: string[]) => xs[week(d) % 4];
  if (!tier) return '';
  const good = tier === '上吉' ? '今天出远门是难得的好日子' : tier === '次吉' ? ['今天出远门合适', '今天日子好，出远门合适', '今天出远门不错'][dayNo(d) % 3] : '';
  if (!car || good) return car ? `${good}，${ROAD[dayNo(d) % 7]}` : good;
  if (tier === '平') return say(['今天出远门照常走', '今天出远门不好不坏，照常走', '今天跑长途照常']);
  return full ? turn(['老黄历说今天不宜出远门，定了的照常走，路上慢一点', '今天老黄历上不宜出远门，该出车照出，车距留大一点', '老黄历说今天不宜出远门，照常出车，头一段慢点开', '今天不宜出远门，出车的照常走，困了就进服务区']) : say(['今天不算好走，照常走', '今天不算好走，照常出车', '今天不算好走，该走照走']); // 每周同一天出车的，四周里不重（N12f-5）
}
/** 出远门的那天：s 那一句（空的不说）；road 'bad' 常跑车的，这天出远门是凶。 */
export interface Trip { s: string; road?: 'bad' }
/** 避开几点那半句，提醒、四格都用它（N18-A）：常跑车的，凶的那天不能只给钟点，像是别的钟点都能跑。v「19–21 点」；told：前面已经说过这天不算好走。 */
export function roadSay(v: string, road?: Trip['road'], told = false): string {
  if (road === 'bad') return v ? `${told ? '' : '出远门不算好走，'}非走不可的，避开 ${v}` : told ? '' : '出远门不算好走';
  return v && `跑长途避开 ${v}`;
}
/** 「带上跑长途避开几点」开着的，每天打头就是这一句（r03g-1）：首页、提醒、日历、小组件都从这里取。没有要避的也说一声（「特别」：盘上标「凶」的照旧别挑，「出远门」那行这么写）；good 好走的那天加在前面。清早 5 点以前的不写：早上看到已经过了，前一晚看又分不清是哪一夜。 */
export const avoidSay = (v: string, good = '') => avoidLeft(`${good ? `${good}，` : '今天'}跑长途${v ? `避开 ${v}` : '没有特别要避的钟点'}`, 5);
/** 说过这一句的，末尾不再接一遍避开几点。 */
export const saidAvoid = (s: string) => /跑长途(避开|没有)/.test(s);
/** 时辰盘底下「出远门」那一行（天天说跑长途避开几点的人）：和首句、提醒是同一句，去掉开头的「今天」（r03h-1：首屏说没有特别要避的，盘底下说今天不宜出远门）。h：此刻几点，看别的日子不给。 */
export const avoidRow = (v: string, h = 5): string => `${avoidLeft(avoidSay(v), h).replace(/^今天/, '')}。`;
/** 过了的钟点不写（L03-P）。v「5–7、15–19 点」，都过了给空；h：此刻、响的时候几点。 */
export const leftOf = (v: string, h: number): string => { const xs = spans(v).filter(([, b]) => b > h).map((x) => span(cut(x, h))); return xs.length ? `${xs.join('、')} 点` : ''; };
export const avoidLeft = (s: string, h: number): string => s.replace(/跑长途避开 ([\d–、]+ 点)/, (_, v: string) => `跑长途${((x) => (x ? `避开 ${x}` : `没有特别要避的钟点${h > 5 ? '了' : ''}`))(leftOf(v, h))}`);
/**
 * 一串日子各说哪一句。不宜的整句只在这一周头一趟说，不看前几天说没说过：哪天打开，同一天都是同一句（第二十九批）。all：这一周已经过了的那几趟也算上，才知道哪趟是头一趟。
 */
export const tripSays = (days: string[], tier: (d: string) => string | undefined, car = true, all: string[] = days): Record<string, string> => Object.fromEntries(days.map((d) => [d, tripSay(tier(d), d, !all.some((v) => v < d && week(v) === week(d)), car)]));
/** 「6 点」「5 点半」「6 点 20 分」。 */
export const clockOf = (at: string) => `${Number(at.slice(0, 2))} 点${at.endsWith(':00') ? '' : at.endsWith(':30') ? '半' : ` ${Number(at.slice(3))} 分`}`;
/** 出门那天早上几点说：他自己设了几点、赶在走之前的，就那会儿（N12-D）；没设、设得比走还晚的，走前一小时。 */
export const ringAt = (go: string, set?: string) => (set && set <= go ? set : [set ?? '08:00', `${String(Math.max(0, Number(go.slice(0, 2)) - 1)).padStart(2, '0')}:${go.slice(3)}`].sort()[0]);
/** 「23–1」是这天清早的那一个时辰（goodHours.ts hourGone），起点记成 -1，不当成夜里 11 点。 */
const spans = (h = '') => [...h.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]).map(([a, b]) => [a > b ? a - 24 : a, b]);
const span = ([a, b]: number[]) => `${(a + 24) % 24}–${b}`;
/** 过到一半的那段，从眼下这个时辰写起：6 点看「3–7」是「5–7」。 */
const cut = ([a, b]: number[], h: number) => [Math.max(a, a + 2 * Math.floor((h - a) / 2)), b];
const clockH = (at: string) => Number(at.slice(0, 2)) + Number(at.slice(3)) / 60;
/** 这个钟点在不在「5–7 点、19–21 点」里头；没给钟点的不算。 */
export const inHours = (at: string, h: string): boolean => { const v = clockH(at); return spans(h).some(([a, b]) => v >= a && v < b); };
/** 「我 6 点走」那个钟点怎样。at「06:00」；bad 要避开的「5–7、15–19 点」；best 挑好的那段「…（15–17 点，下午）」。不带句号。bad 给 undefined 是还没算到那天。 */
export function goSay(at: string, bad: string | undefined, best = '', car = false): string {
  const h = clockH(at), clock = clockOf(at);
  const inside = (xs: number[][]) => xs.find(([a, b]) => h >= a && h < b);
  const no = inside(spans(bad)), yes = inside(spans(best));
  if (no) return `你 ${clock}走，正赶上要避开的 ${span(cut(no, h))} 点：${car ? '挪不了的照走，头一段慢一点；' /* 常跑车的不说票（N12f-7） */ : '有票的照原来的点走，头一段慢一点；自己开车'}不赶的，过了 ${no[1]} 点再走`; // 不叫人推迟：21:30 的飞机，过了 19 点才出门就误机（r08-31-1）
  if (yes) return `你 ${clock}走，正在好钟点里`;
  if (bad === undefined) return `你 ${clock}走，近了再说要不要避开`;
  const next = spans(bad).filter(([a]) => a > h).sort((a, b) => a[0] - b[0])[0];
  return `你 ${clock}走，照常走就行${next ? `，${span(next)} 点找地方歇一歇` : ''}`;
}
/** 一趟一行：「6 点走，不算好走，9–11 点歇」（N12 要什么、N12g-4）。at 没填的只写避开几点；v 没取到的不写钟点。 */
export function tripLine(at: string | undefined, v: string | undefined, t?: Trip): string {
  const h = at ? clockH(at) : 5, xs = spans(v).sort((a, b) => a[0] - b[0]), no = at ? xs.find(([a, b]) => h >= a && h < b) : undefined, next = xs.find(([a]) => a > h);
  const way = t?.road ? '不算好走' : /合适|好日子|不错/.test(t?.s ?? '') ? '好走' : '';
  return [at && `${clockOf(at)}走`, way, no && `赶上 ${span(cut(no, h))} 点，慢一点`, at ? next && `${span(next)} 点歇` : v && avoidSay(v).slice(5)].filter(Boolean).join('，');
}
