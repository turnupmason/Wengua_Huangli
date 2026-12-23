/**
 * 常跑车的人（跑车、网约车、导游；N12-2、N12-3、N12-6）：出车那天早上先说今天出远门行不行，再说避开几点。
 * 等级是选日子「出行」那一个（services/drive.ts 取），避开的钟点是每天一句那一份（DigestDay.v），这里只写成话，不另算。
 */
import { dayNo } from './dayTip';

/** 出远门的等级写成一句；说不宜的七天里只说一回（badAgo：几天前说过），别的那几趟只说照常走。没取到等级给空。car：常跑车的；只是常出门的，不宜的那几天不天天提（F5）。 */
export function tripSay(tier: string | undefined, d: string, badAgo = 99, car = true): string {
  const say = (xs: string[]) => xs[dayNo(d) % xs.length];
  if (!tier) return '';
  if (tier === '上吉') return '今天出远门是难得的好日子';
  if (tier === '次吉') return say(['今天出远门合适', '今天日子好，出远门合适']);
  if (tier === '平') return !car ? '' /* 不天天说出门（D-0044） */ : say(['今天出远门照常走', '今天出远门不好不坏，照常走', '今天跑长途照常']);
  if (!car) return badAgo < 7 ? '' : ['今天不宜出远门，近处照常', '老黄历说今天不宜出远门', '今天不宜出远门，在近处转转', '今天不宜出远门，出差、旅行另挑'][Math.floor(dayNo(d) / 7) % 4]; // 七天一回、四句轮着，二十天里不重
  return badAgo < 7 ? say(['照常走，路上稳着点', '照常出车，不赶时间', '照常走，困了就进服务区']) : '老黄历说今天不宜出远门，定了的照常走，路上慢一点';
}
/** 一串日子各说哪一句：前面说过不宜的，七天里不再说。bad：上一回说不宜是哪天。 */
export function tripSays(days: string[], tier: (d: string) => string | undefined, bad = '', car = true): Record<string, string> {
  return Object.fromEntries([...days].sort().map((d) => {
    const t = tier(d), s = tripSay(t, d, bad ? dayNo(d) - dayNo(bad) : 99, car);
    if (s.includes('不宜出远门')) bad = d;
    return [d, s];
  }));
}
const spans = (h = '') => [...h.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
/** 「我 6 点走」那个钟点怎样。at「06:00」；bad 要避开的「5–7、15–19 点」；best 挑好的那段「…（15–17 点，下午）」。不带句号。bad 给 undefined 是还没算到那天。 */
export function goSay(at: string, bad: string | undefined, best = ''): string {
  const h = Number(at.slice(0, 2)) + Number(at.slice(3)) / 60, clock = `${Number(at.slice(0, 2))} 点${at.endsWith(':00') ? '' : at.endsWith(':30') ? '半' : ` ${Number(at.slice(3))} 分`}`;
  const inside = (xs: number[][]) => xs.find(([a, b]) => h >= a && h < b);
  const no = inside(spans(bad)), yes = inside(spans(best));
  if (no) return `你 ${clock}走，正赶上要避开的 ${no[0]}–${no[1]} 点：能挪就等过了 ${no[1]} 点，挪不了的照走，头一段慢一点`;
  if (yes) return `你 ${clock}走，正在好钟点里`;
  if (bad === undefined) return `你 ${clock}走，近了再说要不要避开`;
  const next = spans(bad).filter(([a]) => a > h).sort((a, b) => a[0] - b[0])[0];
  return `你 ${clock}走，照常走就行${next ? `，${next[0]}–${next[1]} 点找地方歇一歇` : ''}`;
}
