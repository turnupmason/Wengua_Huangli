/**
 * 常跑车的人（跑车、网约车、导游；N12-2、N12-3、N12-6）：出车那天早上先说今天出远门行不行，再说避开几点。
 * 等级是选日子「出行」那一个（services/drive.ts 取），避开的钟点是每天一句那一份（DigestDay.v），这里只写成话，不另算。
 */
import { dayNo } from './dayTip';

const week = (d: string) => Math.floor((dayNo(d) + 3) / 7); // 周一起
/** 三种说法配七样叮嘱，各轮各的：天天跑车的，二十天里也不听同一句。 */
const ROAD = ['路上慢一点', '出门前看眼路况', '证件再看一眼', '充电线带上', '早点动身，不用赶', '出门前看眼天气', '到了报个平安'];
/** 出远门的等级写成一句；不宜的整句一周只说一回（full），别的那几趟说得轻一点，照样听得出不算好走（N12-F）。没取到等级给空。car：常跑车的；只是常出门的，不宜的那几天不天天提（F5）。 */
export function tripSay(tier: string | undefined, d: string, full = true, car = true): string {
  const say = (xs: string[]) => `${xs[dayNo(d) % 3]}，${ROAD[dayNo(d) % 7]}`, turn = (xs: string[]) => xs[week(d) % 4];
  if (!tier) return '';
  if (tier === '上吉') return `今天出远门是难得的好日子，${ROAD[dayNo(d) % 7]}`;
  if (tier === '次吉') return say(['今天出远门合适', '今天日子好，出远门合适', '今天出远门不错']);
  if (tier === '平') return !car ? '' /* 不天天说出门（D-0044） */ : say(['今天出远门照常走', '今天出远门不好不坏，照常走', '今天跑长途照常']);
  if (!car) return full || tier === '大凶' /* 大凶的那天不轻描淡写（N18-M） */ ? turn(['今天不宜出远门，近处照常', '老黄历说今天不宜出远门', '今天不宜出远门，在近处转转', '今天不宜出远门，出差、旅行另挑']) : '';
  return full ? turn(['老黄历说今天不宜出远门，定了的照常走，路上慢一点', '今天老黄历上不宜出远门，该出车照出，车距留大一点', '老黄历说今天不宜出远门，照常出车，头一段慢点开', '今天不宜出远门，出车的照常走，困了就进服务区']) : say(['今天不算好走，照常走', '今天不算好走，照常出车', '今天不算好走，该走照走']); // 每周同一天出车的，四周里不重（N12f-5）
}
/** 出远门的那天：s 那一句（空的不说）；road 'bad' 这天出远门是凶，'back' 昨天刚出的远门，人多半在回来的路上。 */
export interface Trip { s: string; road?: 'bad' | 'no' | 'back'; /** 不宜那天，往后头一个能走的日子（D-0045，N18） */ next?: string; /** 好日子还远，这两天里有个「平」也能走（N18-Z） */ soon?: string }
/** 避开几点那半句，提醒、四格都用它（N18-A）：凶的那天不能只给钟点，像是别的钟点都能跑。v「19–21 点」；told：前面已经说过这天不宜。 */
export function roadSay(v: string, road?: Trip['road'], told = false): string {
  if (road === 'back') return v && `回来的路上避开 ${v}`;
  if (road === 'no') return `${told ? '' : `不宜出远门${v && '，'}`}${v && `非走不可的，避开 ${v}`}`; // 不是常跑车的：和首页、选日子同一个「不宜」（r27-C3）
  if (road === 'bad') return v ? `${told ? '' : '出远门不算好走，'}非走不可的，避开 ${v}` : told ? '' : '出远门不算好走';
  return v && `跑长途避开 ${v}`;
}
/**
 * 一串日子各说哪一句。不宜的整句只在这一周头一趟说，不看前几天说没说过：哪天打开，同一天都是同一句（第二十九批）。all：这一周已经过了的那几趟也算上，才知道哪趟是头一趟。
 */
export function tripSays(days: string[], tier: (d: string) => string | undefined, car = true, /** 自己开了「每天说一声」的：不宜的四天里打头说一回，中间几天只在末尾带一句（r35f-3：连着六晚同一个开头） */ each = false, all: string[] = days): Record<string, string> {
  return Object.fromEntries([...days].sort().map((d) => {
    const t = tier(d);
    return [d, each ? (/凶/.test(t ?? '') && dayNo(d) % 4 ? '' : tripSay(t, d, true, t === '平' /* 自己开了的，能走的平日子也说（N18-S） */)) : tripSay(t, d, !all.some((v) => v < d && week(v) === week(d)), car)];
  }));
}
/** 「6 点」「5 点半」「6 点 20 分」。 */
export const clockOf = (at: string) => `${Number(at.slice(0, 2))} 点${at.endsWith(':00') ? '' : at.endsWith(':30') ? '半' : ` ${Number(at.slice(3))} 分`}`;
/** 出门那天早上几点说：他自己设了几点、赶在走之前的，就那会儿（N12-D）；没设、设得比走还晚的，走前一小时。 */
export const ringAt = (go: string, set?: string) => (set && set <= go ? set : [set ?? '08:00', `${String(Math.max(0, Number(go.slice(0, 2)) - 1)).padStart(2, '0')}:${go.slice(3)}`].sort()[0]);
const spans = (h = '') => [...h.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
/** 「我 6 点走」那个钟点怎样。at「06:00」；bad 要避开的「5–7、15–19 点」；best 挑好的那段「…（15–17 点，下午）」。不带句号。bad 给 undefined 是还没算到那天。 */
/** 这个钟点在不在「5–7 点、19–21 点」里头；没给钟点的不算。 */
export const inHours = (at: string, h: string): boolean => { const v = Number(at.slice(0, 2)) + Number(at.slice(3)) / 60; return spans(h).some(([a, b]) => v >= a && v < b); };
export function goSay(at: string, bad: string | undefined, best = '', car = false): string {
  const h = Number(at.slice(0, 2)) + Number(at.slice(3)) / 60, clock = clockOf(at);
  const inside = (xs: number[][]) => xs.find(([a, b]) => h >= a && h < b);
  const no = inside(spans(bad)), yes = inside(spans(best));
  if (no) return `你 ${clock}走，正赶上要避开的 ${no[0]}–${no[1]} 点：${car ? '挪不了的照走，头一段慢一点；' /* 常跑车的不说票（N12f-7） */ : '有票的照原来的点走，头一段慢一点；自己开车'}不赶的，过了 ${no[1]} 点再走`; // 不叫人推迟：21:30 的飞机，过了 19 点才出门就误机（r08-31-1）
  if (yes) return `你 ${clock}走，正在好钟点里`;
  if (bad === undefined) return `你 ${clock}走，近了再说要不要避开`;
  const next = spans(bad).filter(([a]) => a > h).sort((a, b) => a[0] - b[0])[0];
  return `你 ${clock}走，照常走就行${next ? `，${next[0]}–${next[1]} 点找地方歇一歇` : ''}`;
}
