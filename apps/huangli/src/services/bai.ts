/** 拜神的人下一次是哪天（N15-3）：勾过的初一十五、勾过的神、自己记的神，谁近说谁。带历法库，按需加载。 */
import { gap, occurrences, plus } from '../domain/familyDays';
import { moonDays, shenDays } from '../domain/lunarNext';
import { readFamily } from './family';
import { readRemind } from './remindStore';
import { yaName } from '../domain/remind';
import { isYa } from '../domain/ya';

/** 「初一还有 5 天」「明天是三山国王圣诞，香烛果品先备好」；当天的不在这里说。一样都没勾给 null。 */
export function baiNext(today: string): { say: string; date: string } | null {
  const r = readRemind(), from = plus(today, 1);
  const xs = [
    ...(r.moon ? moonDays(from).slice(0, 2).map((x) => ({ date: x.date, name: x.lunar /* 写全「腊月初一」：年底只说「初一」，头一个想到大年初一（盲审 s19） */ })) : []),
    ...(r.ya ? moonDays(from, isYa).slice(0, 2).map((x) => ({ date: x.date, name: `${x.lunar.slice(-2)}${yaName(x.lunar)}` })) : []),
    ...shenDays(r.gods ?? [], from).filter((x) => gap(x.date, today) <= 30 /* 还有 242 天的不天天占一行（p04-新3、r33-4） */).map((x) => ({ date: x.date, name: x.what ?? `${x.name}神诞` })),
    ...readFamily().filter((x) => x.kind === 'god').map((x) => { const [o] = occurrences(x, from); return { date: o.date, name: o.title }; }).filter((x) => gap(x.date, today) <= 30 /* 自己记的神诞也一样（r18c-7） */),
  ].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!xs.length) return null;
  const n = gap(xs[0].date, today), names = xs.filter((x) => x.date === xs[0].date).map((x) => x.name).slice(0, 2).join('，');
  return { date: xs[0].date, say: n === 1 ? `明天是${names}，香烛果品先备好` : `${names}还有 ${n} 天` };
}

/** 这天是自己勾的、自己记的哪位的神诞：当天排在最前面，名字照他记的写（盲审 s17：前一晚说了，当天反倒没有）。 */
export const baiToday = (day: string): string[] => [
  ...shenDays(readRemind().gods ?? [], day).filter((x) => x.date === day).map((x) => x.what ?? `${x.name}神诞`),
  ...readFamily().filter((x) => x.kind === 'god').map((x) => occurrences(x, day)[0]).filter((o) => o.date === day).map((o) => o.title),
];
