/**
 * 常跑车的人（跑车、网约车、导游；N12-2、N12-3、N12-6）：出车那天早上头一句说跑长途避开几点，填了平常几点走的，后面接他那个钟点怎样。
 * 等级是选日子「出行」那一个（services/drive.ts 取），避开的钟点是每天一句那一份（DigestDay.v），这里只写成话，不另算。
 */
import { dayNo } from './ganzhi';

/** 出远门好走的那天加半句；不好走的不说，只给钟点（r03g-1、r03h-2：天天「今天不算好走」，听着堵心，还是得走）。好不好走，「出门」那格和「往后几趟」里写着。 */
export const tripSay = (tier: string | undefined, d: string): string => (tier === '上吉' ? '今天出远门是难得的好日子' : tier === '次吉' ? ['今天出远门合适', '今天日子好，出远门合适', '今天出远门不错'][dayNo(d) % 3] : '');
/** 出远门的那天：s 那一句（空的不说）；road 'bad' 这天出远门是凶。 */
export interface Trip { s: string; road?: 'bad' }
/** 「跑长途避开几点」：常跑车的、「带上跑长途避开几点」开着的，每天打头就是这一句（r03g-1、r03h-2），首页、提醒、日历、小组件都从这里取。没有要避的也说一声（「特别」：盘上标「凶」的照旧别挑，「出远门」那行这么写）；good 好走的那天加在前面；at 平常几点走。清早 5 点以前的不写：早上看到已经过了，前一晚看又分不清是哪一夜。 */
export const avoidSay = (v: string, good = '', at?: string, xiong = '') => `${avoidLeft(`${good ? `${good}，` : '今天'}跑长途${v ? `避开 ${v}` : '没有特别要避的钟点'}`, 5)}${at && (leftOf(v, 5) || inHours(at, xiong)) ? `。${goTail(at, v, xiong)}` : ''}`;
const HARD = '这段钟点书上算凶：挪不了的照走，头一段慢一点';
/** 出远门是凶的那天，常跑车的听到的同一句：首页、时辰盘、这一周都写它；「出远门」那格的凶说的是专门挑日子（盲审六 x25f-3）。 */
const ANYWAY = '常跑的照常走';
/** 他那个钟点怎样，跟在避开几点后面。 */
function goTail(at: string, v: string, xiong: string): string {
  const h = clockH(at), xs = spans(v).sort((a, b) => a[0] - b[0]), no = xs.find(([a, b]) => h >= a && h < b), next = xs.find(([a]) => a > h);
  return `你 ${clockOf(at)}走，${no ? `正赶上 ${span(cut(no, h))} 点，头一段慢一点` : inHours(at, xiong) ? HARD /* 他走的那段盘上标凶，打头就说，不等翻到时辰盘（盲审六 x25f-4） */ : next ? `${span(next)} 点找地方歇一歇` : '照常走就行'}`;
}
/** 说过这一句的，末尾不再接一遍避开几点。 */
export const saidAvoid = (s: string) => /跑长途(避开|没有)/.test(s);
/** 时辰盘底下「出远门」那一行（天天说跑长途避开几点的人）：和首句、提醒是同一句，去掉开头的「今天」（r03h-1：首屏说没有特别要避的，盘底下说今天不宜出远门）。h：此刻几点，看别的日子不给。 */
export const avoidRow = (v: string, h = 5): string => `${avoidLeft(avoidSay(v), h).replace(/^今天/, '')}。`;
/** 过了的钟点不写（L03-P）。v「5–7、15–19 点」，都过了给空；h：此刻、响的时候几点。他走的那个点过了，后半句也不说。 */
export const leftOf = (v: string, h: number): string => { const xs = spans(v).filter(([, b]) => b > h).map((x) => span(cut(x, h))); return xs.length ? `${xs.join('、')} 点` : ''; };
export const avoidLeft = (s: string, h: number): string => s.replace(/。你 (\d+) 点(?:半|\s\d+ 分)?走，[^。]*/, (x, a: string) => (h > Number(a) ? '' : x)).replace(/跑长途避开 ([\d–、]+ 点)/, (_, v: string) => `跑长途${((x) => (x ? `避开 ${x}` : `没有特别要避的钟点${h > 5 ? '了' : ''}`))(leftOf(v, h))}`);
/** 「6 点」「5 点半」「6 点 20 分」。 */
export const clockOf = (at: string) => `${Number(at.slice(0, 2))} 点${at.endsWith(':00') ? '' : at.endsWith(':30') ? '半' : ` ${Number(at.slice(3))} 分`}`;
/** 出门那天早上几点说：他自己设了几点、赶在走之前的，就那会儿（N12-D）；没设、设得比走还晚的，走前一小时。 */
export const ringAt = (go: string, set?: string) => (set && set <= go ? set : [set ?? '08:00', `${String(Math.max(0, Number(go.slice(0, 2)) - 1)).padStart(2, '0')}:${go.slice(3)}`].sort()[0]);
/** 「23–1」是这天清早的那一个时辰（goodHours.ts hourGone），起点记成 -1，不当成夜里 11 点。 */
const spans = (h = '') => [...h.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]).map(([a, b]) => [a > b ? a - 24 : a, b]);
const span = ([a, b]: number[]) => `${(a + 24) % 24}–${b % 24}`;
/** 过到一半的那段，从眼下这个时辰写起：6 点看「3–7」是「5–7」。 */
const cut = ([a, b]: number[], h: number) => [Math.max(a, a + 2 * Math.floor((h - a) / 2)), b];
const clockH = (at: string) => Number(at.slice(0, 2)) + Number(at.slice(3)) / 60;
/** 这个钟点在不在「5–7 点、19–21 点」里头；没给钟点的不算。 */
export const inHours = (at: string, h: string): boolean => { const v = clockH(at); return spans(h).some(([a, b]) => v >= a && v < b); };
/** 「只有 7–9 点、22:10–23 点能用」：这个钟点在不在里头；选日子、推算同一句（出门按不按钟点说，盲审二 s19m-4）。 */
export const inOnly = (at: string, only: string): boolean => [...only.matchAll(/(\d+)(?::(\d+))?–(\d+)/g)].some(([, a, m = 0, b]) => clockH(at) >= +a + +m / 60 && clockH(at) < +b);
/** 23 点以后走的，算第二天的子时：看第二天那张盘清早那一段避不避（next 第二天要避开的），写成当晚的钟点；别的照当天的。 */
export const lateBad = (at: string, v: string | undefined, next?: string): string | undefined => { if (at < '23:00' || next === undefined) return v; const z = spans(next).find(([a]) => a < 0); return z ? `23–${z[1] + 24} 点` : ''; };
/** 「我 6 点走」那个钟点怎样。at「06:00」；bad 要避开的「5–7、15–19 点」；best 挑好的那段「…（15–17 点，下午）」。不带句号。bad 给 undefined 是还没算到那天。 */
export function goSay(at: string, bad: string | undefined, best = '', car = false, /** 盘上标凶的几段（services/digest.ts mineHours） */ xiong = '', /** 这天出远门是凶（driveSays 的 road） */ road = false): string {
  const h = clockH(at), clock = clockOf(at);
  const inside = (xs: number[][]) => xs.find(([a, b]) => h >= a && h < b);
  const no = inside(spans(bad)), yes = inside(spans(best));
  // 叫人等到几点再走，先看那个钟点自己能不能走：后面紧跟着避开的、标凶的，一直等到过完（盲审四 v28m-4：过了 11 点再走，午时又是凶时）
  const out = (e: number): number => { const s = [...spans(bad), ...spans(xiong)].find(([a, b]) => e >= a && e < b); return s ? out(s[1]) : e; };
  const end = no ? out(no[1]) : 0;
  if (no) return `你 ${clock}走，正赶上要避开的 ${span(cut(no, h))} 点：${car ? '挪不了的照走，头一段慢一点；' /* 常跑车的不说票（N12f-7） */ : '有票的照原来的点走，头一段慢一点；自己开车'}不赶的，${end <= 21 ? `过了 ${end} 点再走` : '换个钟点'}`; // 不叫人推迟：21:30 的飞机，过了 19 点才出门就误机（r08-31-1）
  if (yes) return `你 ${clock}走，正在好钟点里`;
  if (bad === undefined) return `你 ${clock}走，近了再说要不要避开`;
  // 避开的几段里本来不列标凶的，盘上写着「大凶」，这里不能说照常走就行（盲审四 v02m-1）
  if (inside(spans(xiong))) return `你 ${clock}走，${car ? HARD : `这段钟点书上算凶：票定了的照走，头一段慢一点；没定的${((x) => (x ? `改到 ${x}` : '换个钟点'))(/\d+–\d+ 点/.exec(best)?.[0])}`}`;
  const next = spans(bad).filter(([a]) => a > h).sort((a, b) => a[0] - b[0])[0];
  return `你 ${clock}走，${road ? ANYWAY : '照常走就行'}${next ? `，${car ? '' : '开车的 ' /* 坐飞机、坐车的没法找地方歇（盲审四 v18m-7） */}${span(next)} 点找地方歇一歇` : ''}`;
}
/** 一趟一行：「6 点走，常跑的照常走，9–11 点歇」（N12 要什么、N12g-4）。at 没填的只写避开几点；v 没取到的不写钟点。 */
export function tripLine(at: string | undefined, v: string | undefined, t?: Trip, xiong = ''): string {
  const h = at ? clockH(at) : 5, xs = spans(v).sort((a, b) => a[0] - b[0]), no = at ? xs.find(([a, b]) => h >= a && h < b) : undefined, next = xs.find(([a]) => a > h);
  const hard = !!at && !no && inHours(at, xiong), way = t?.road ? !hard && ANYWAY : /合适|好日子|不错/.test(t?.s ?? '') ? '好走' : '';
  return [at && `${clockOf(at)}走`, way, no && `赶上 ${span(cut(no, h))} 点，慢一点`, hard && '这段钟点书上算凶，慢一点', at ? next && `${span(next)} 点歇` : v && avoidSay(v).slice(5)].filter(Boolean).join('，');
}
