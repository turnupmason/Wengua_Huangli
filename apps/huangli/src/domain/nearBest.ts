import { ZANG_EV } from './calendarShare';
import { CHONG, dayGz, zhiAt } from './ganzhi';
/**
 * 一件事往后哪天好，只算这一处（D-0042 第八节，L02-D）：最近的一天，加它后面七天里更好的一天。
 * 常看、最近的好日子、「往后几天」、「这一周」、过年安排、选日子都从这里取，几页说同一天。
 * 理发也只看这一个等级（填了生日的按出生年算过）；《宿曜经》按生日另有一套忌日，和它对不上，不拿来推日子（D-0042 第十节，N03-16）。
 */
export interface NearDay { d: string; tier?: string; /** 白天没有能用的时辰 */ none?: boolean }
export interface Near { d: string; t: string; /** 更好的那天；没有就不给 */ best?: { d: string; t: string; /** 不是等级更好，是要上班日办的看这天 */ work?: true; /** 不是等级更好，是过完年的头一个 */ after?: true } }
const SCORE: Record<string, number> = { 上吉: 2, 次吉: 1 };
const good = (x: NearDay) => !!SCORE[x.tier ?? ''] && !x.none;

/**
 * 头一个能办的：吉的就是它；「平」的要往后七天都没有吉的才算。只看这天自己，日子没过去就一直是它，不今天说这天、明天又说那天（D-0042 第三节）。
 * 后面不到七天可看的「平」先不定。
 * shy：这件事要让开的（杨公忌、四离四绝）；头一个逢上的，往后七天里有一样好、不逢的给那天，和选日子那张卡同一条。
 */
export function nearBest(xs: NearDay[], shy?: (d: string) => unknown): Near | null {
  const k = xs.findIndex((y, i) => good(y) || (y.tier === '平' && !y.none && i + 7 < xs.length && !xs.slice(i + 1, i + 8).some(good)));
  if (k < 0) return null;
  const score = (y: NearDay) => SCORE[y.tier ?? ''] ?? 0, x = (shy?.(xs[k].d) ? xs.slice(k + 1, k + 8).find((y) => !y.none && !shy(y.d) && (y.tier === '平' || good(y)) && score(y) >= score(xs[k])) : undefined) ?? xs[k];
  const up = good(x) ? xs.slice(xs.indexOf(x) + 1, k + 8).filter((y) => good(y) && !shy?.(y.d) && score(y) > score(x)).sort((a, b) => score(b) - score(a))[0] : undefined;
  return { d: x.d, t: x.tier!, ...(up ? { best: { d: up.d, t: up.tier! } } : {}) };
}
/** 2026–2060 年正月初一，一月一日算 1、每月按 31 天数；首屏不带历法库，tests/round12-T2.test.ts 和历法库逐年对。shortcut: 只到 2060 年，往后的年份补进这一行。 */
const SPRING = [48, 37, 26, 44, 34, 23, 42, 31, 50, 39, 28, 46, 35, 24, 43, 32, 22, 41, 30, 48, 37, 26, 45, 33, 23, 42, 32, 50, 39, 28, 46, 35, 24, 43, 33];
/** 眼下这个年、或下一个年的正月初一；last：过了初几算下一年。表外给空。 */
export function nextSpring(today: string, last = 8): string {
  for (const y of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
    const n = SPRING[y - 2026];
    const d = n && new Date(Date.UTC(y, n > 31 ? 1 : 0, n > 31 ? n - 31 : n));
    if (d && new Date(+d + (last - 1) * 864e5).toISOString().slice(0, 10) >= today) return d.toISOString().slice(0, 10);
  }
  return '';
}
/** 年后开工先说这句：初四到初八是哪几天（N02-2）。 */
export function kaigongSay(today: string): string {
  const s = nextSpring(today);
  const at = (n: number) => { const d = new Date(Date.parse(s) + (n - 1) * 864e5); return `初${'四五六七八'[n - 4]}${d.getUTCMonth() + 1}月${d.getUTCDate()}日（周${'日一二三四五六'[d.getUTCDay()]}）`; };
  return `年后开工、开门多在初四到初八，照习俗的日子办就好，不用另挑${s ? `：${[4, 5, 6, 7, 8].map(at).join('、')}` : ''}。`;
}
/** 本来就是过年办的：约饭宴客、上香、祈福、出远门（回娘家），除夕到初三照推。 */
const YEAR_OK = new Set(['yanke', 'manyue', 'bairi', 'jisi', 'qifu', 'chuxing']);
/** 除夕到初三：搬家、签约、理发这类不拿来当「最近的一天」（N03-5）。只管替他推哪天，月历和等级照旧。 */
export function yearEnd(e: string, d: string): boolean {
  const n = SPRING[Number(d.slice(0, 4)) - 2026];
  if (!n || YEAR_OK.has(e)) return false;
  const gap = (Date.parse(d) - Date.UTC(Number(d.slice(0, 4)), n > 31 ? 1 : 0, n > 31 ? n - 31 : n)) / 864e5;
  return gap >= (e === 'titai' ? 0 /* 过年前剃头是老习惯，除夕照推 */ : -1) && gap <= 2;
}
/** 除夕到初三不当「最好」「最近」推（N18-G），和首页同一条；选日子的预告、会员的排行用它让开。 */
export const springSkip = (e: string, from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10)).filter((d) => yearEnd(e, d));
/** 满月酒、百日宴、剃胎头、学坐、断奶：没填宝宝生日，也算得出这阵子办的宝宝多大、属什么；冲到这个属相的那天不推（2026-12-31 官网盲审：10 月 1 日冲羊，那阵子满月的全属羊）。 */
const yearFrom = (d: string) => Number(d.slice(0, 4)) - (d.slice(5) < '02-04' ? 1 : 0); // 立春只差一天，多大本来就是约数，不为它把立春时刻表带进首屏
const KID_AGE: Record<string, [number, number]> = { manyue: [28, 45], bairi: [95, 115], titai: [28, 115], zuolan: [150, 270], duanru: [180, 540] };
export const kidSkip = (e: string, from: string, n: number): string[] => (KID_AGE[e] ? Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10)).filter((d) => KID_AGE[e].some((age) => zhiAt(yearFrom(new Date(Date.parse(d) - age * 864e5).toISOString().slice(0, 10)) - 4) === CHONG(dayGz(d)[1]))) : []);
/** 请工人到家里来做的几件：放假约不到人、邻居在家，那几天不当头一个推，和室内装修一样（第二十八轮盲审 j22：修厨房推了正月初四）。只动先后，等级不变。 */
export const HOME_WORK: ReadonlySet<string> = new Set(['zhuangxiu', 'anmen', 'xiuchu', 'zuoce', 'nibi', 'chaiwu']);
export const offSkip = (e: string, from: string, off: (d: string) => boolean): string[] => (HOME_WORK.has(e) ? Array.from({ length: 400 }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10)).filter(off) : []);
/** 什么资料都没有的人，选日子不推的那几天（全的在 services/ahead.ts skipDays，没资料时两处一样，tests/first-load.test.tsx）。 */
export const skipPlain = (e: string, from: string, off: (d: string) => boolean): string[] | undefined => (e === 'zhuangxiu' ? Array.from({ length: 62 }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10)).filter(off) : ZANG_EV.has(e) ? undefined : [...new Set([...offSkip(e, from, off), ...springSkip(e, from, 400), ...kidSkip(e, from, 400)])]);
/** 这天是不是除夕：推到它就写明（N18-G）。 */
export const isEve = (d: string) => nextSpring(d) === new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);
/** 同一个月写「23日」，别的月写「1月23日」。 */
export const shortDay = (d: string, at: string) => `${d.slice(0, 7) === at.slice(0, 7) ? '' : `${Number(d.slice(5, 7))}月`}${Number(d.slice(8))}日`;
/** 「最近23日，更好的26日」；只有一天的给「23日」。day：那一页怎么写日子。 */
export const nearSay = (x: Near, day0: (d: string) => string) => { const day = (d: string) => `${day0(d)}${isEve(d) ? '除夕' : ''}`; return x.best?.after ? `${day(x.d)}，年后${day(x.best.d)}` : x.best ? `最近${day(x.d)}，${x.best.work ? '上班日' : '更好的'}${day(x.best.d)}` : day(x.d); };
