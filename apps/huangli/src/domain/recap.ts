/** 「我的」页「这个月」（D-0040 第六节；D-0042：每个月都有内容，不只办成事的那个月有）：只数这台设备上记着的事，不打分、不排名。 */
import type { Ask } from './asks';
import { CALENDAR_ONLY } from './flags';
import { mdOf } from './familyDays';
import type { MyDream } from './myDreams';

interface Named { name: string; date: string }
export interface Month {
  /** 办过的，how：顺利、有点小插曲 */ done: (Named & { how?: string })[];
  /** 家里的日子，这个月已经过了的（L04-D） */ gone?: Named[];
  /** 定好的、家里的、过节的 */ coming: Named[];
  /** 往后的初一、十五 */ moons: Named[];
  /** 吉利的日子 */ good: string[];
  /** 冲自己（没填自己的，冲家里头一位）的日子 */ chong?: { who: string; days: string[] };
  asks: Ask[]; dreams: MyDream[];
}
const some = (xs: string[], n: number) => `${xs.slice(0, n).join('、')}${xs.length > n ? `，还有 ${xs.length - n} 个` : ''}`;
/** 一行一样：[叫什么, 内容]。没有的那样不列；初一十五月底没有了就给下个月的，所以哪天看都有。 */
export function monthRows(today: string, x: Month): [string, string][] {
  const ym = today.slice(0, 7);
  const here = (d: string) => d.startsWith(ym);
  const asks = x.asks.filter((a) => here(a.at ?? a.date));
  const marked = asks.filter((a) => typeof a.hit === 'boolean');
  const dreams = x.dreams.filter((d) => here(d.date)).length;
  const at = (v: Named) => `${mdOf(v.date)} ${v.name}`;
  const rows: [string, string][] = [
    ['办过的', some(x.done.filter((d) => here(d.date)).map((d) => `${at(d)}${d.how ? `（${d.how}）` : ''}`), 5)],
    ['过了的', some((x.gone ?? []).filter((d) => here(d.date) && d.date < today).map(at), 5)],
    ['还有这些', some(x.coming.filter((d) => here(d.date) && d.date >= today).map(at), 6)],
    ['初一十五', ((ms) => `${ms[0] && !here(ms[0].date) ? '下个月 ' : ''}${ms.map((m) => `${mdOf(m.date)} ${m.name}`).join('、')}`)(x.moons.filter((m) => m.date >= today).slice(0, 2))],
    ['吉利的日子', some(x.good.filter((d) => here(d) && d >= today).map(mdOf), 5)],
    [`冲${x.chong?.who}的`, some((x.chong?.days ?? []).filter((d) => here(d) && d >= today).map(mdOf), 5)],
    // App 首版没有小六壬、解梦，这两行连字一起不打进包
    ...(CALENDAR_ONLY ? [] : [['问过的', asks.length ? `${asks.length} 件${marked.length ? `，标过的 ${marked.length} 次里准了 ${marked.filter((a) => a.hit).length} 次` : ''}` : ''], ['解过的梦', dreams ? `${dreams} 个` : '']] as [string, string][]),
  ];
  return rows.filter(([, v]) => v);
}
