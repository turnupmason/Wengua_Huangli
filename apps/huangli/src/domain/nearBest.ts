/**
 * 一件事往后哪天好，只算这一处（D-0042 第八节，L02-D）：最近的一天，加它后面七天里更好的一天。
 * 常看、最近的好日子、「往后几天」、「这一周」、过年安排、选日子都从这里取，几页说同一天。
 * 按他生日不宜剪的（slow）一律不推，几页都一样；手上这几天全是 slow 就给 null，由调用的人往后再取（N03-12、L04-H）。
 */
export interface NearDay { d: string; tier?: string; /** 白天没有能用的时辰 */ none?: boolean; /** 按本人生日这天不宜剪（forMe.ts cutSlow）：不当「最近」「更好」 */ slow?: boolean }
export interface Near { d: string; t: string; /** 更好的那天；没有就不给 */ best?: { d: string; t: string } }
/** 理发，黄历说可以、按生日不宜剪的那天写这句，几页同一句；「慢半拍」没人看得懂（N09-新4）。 */
export const SLOW_CUT = '黄历说可以剪；按你的生日换一天更好';
const SCORE: Record<string, number> = { 上吉: 2, 次吉: 1 };
const good = (x: NearDay) => !!SCORE[x.tier ?? ''] && !x.none && !x.slow;

/**
 * 头一个能办的：吉的就是它；「平」的要往后七天都没有吉的才算。只看这天自己，日子没过去就一直是它，不今天说这天、明天又说那天（D-0042 第三节）。
 * 后面不到七天可看的「平」先不定。
 */
export function nearBest(xs: NearDay[]): Near | null {
  const k = xs.findIndex((y, i) => good(y) || (y.tier === '平' && !y.none && !y.slow && i + 7 < xs.length && !xs.slice(i + 1, i + 8).some(good)));
  if (k < 0) return null;
  const x = xs[k], score = (y: NearDay) => SCORE[y.tier ?? ''];
  const up = good(x) ? xs.slice(k + 1, k + 8).filter((y) => good(y) && score(y) > score(x)).sort((a, b) => score(b) - score(a))[0] : undefined;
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
/** 除夕到初三：搬家、出远门、理发这类不拿来当「最近的一天」（N03-5）；约人吃饭、上香照旧。 */
export function yearEnd(e: string, d: string): boolean {
  const n = SPRING[Number(d.slice(0, 4)) - 2026];
  if (!n || e === 'yanke' || e === 'jisi' || e === 'qifu') return false;
  const gap = (Date.parse(d) - Date.UTC(Number(d.slice(0, 4)), n > 31 ? 1 : 0, n > 31 ? n - 31 : n)) / 864e5;
  return gap >= -1 && gap <= 2;
}
/** 同一个月写「23日」，别的月写「1月23日」。 */
export const shortDay = (d: string, at: string) => `${d.slice(0, 7) === at.slice(0, 7) ? '' : `${Number(d.slice(5, 7))}月`}${Number(d.slice(8))}日`;
/** 「最近 23日，更好的 26日」；只有一天的给「23日」。day：那一页怎么写日子。 */
export const nearSay = (x: Near, day: (d: string) => string) => (x.best ? `最近 ${day(x.d)}，更好的 ${day(x.best.d)}` : day(x.d));
