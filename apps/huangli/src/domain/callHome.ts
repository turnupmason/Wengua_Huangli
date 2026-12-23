/** 人在国外、家里人在国内的，电话几点打、国内几点跨年（30 天验收 N33-2、3，N34-6：悉尼早上 8 点响，国内才 5 点）。差一小时以内的不说。 */
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
/** 这边比国内快几小时（慢的是负数），夏令时按那一天算；认不出的、差一小时以内的给 0。 */
export function aheadOf(date: string, tz = zone()): number {
  if (!tz || /^(UTC|GMT|Etc)/.test(tz)) return 0;
  try {
    const at = Date.parse(`${date}T04:00:00Z`); // 国内正午
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
    const h = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - at) / 3600000 - 8;
    return Math.abs(h) <= 1 ? 0 : h;
  } catch { return 0; }
}
const clock = (h: number) => `${h < 6 ? '凌晨' : h < 9 ? '早上' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'} ${h < 1 ? 12 : h < 13 ? Math.floor(h) : Math.floor(h) - 12} 点${h % 1 ? '半' : ''}`;
const gapSay = (h: number) => { const n = Math.abs(h); return `国内比这边${h < 0 ? '早' : '晚'} ${Math.floor(n)} ${n % 1 ? '个半' : ''}小时`; };
/** 国内早上 8 点到晚上 9 点打过去，合这边几点。不带句号；不用换算的给空。 */
export function callHome(date: string, tz?: string): string {
  const h = aheadOf(date, tz);
  if (!h) return '';
  const from = 8 + h, to = 21 + h;
  return `${gapSay(h)}，家里人在国内的，${h > 0 ? `这边${clock(from)}以后打` : to >= 9 ? `这边${clock(to)}前打` : `这边前一天${clock(from + 24)}以后打，那边正是当天；当天${clock(to)}前打也来得及`}`;
}
/** 除夕：国内开饭、跨年是这边几点。 */
export function eveHome(date: string, tz?: string): string {
  const h = aheadOf(date, tz);
  if (!h) return '';
  const meal = 18 + h, mid = 24 + h;
  return `${meal >= 7 && meal < 23 ? `国内傍晚 6 点吃年夜饭，是这边${clock(meal)}；` : ''}国内零点，是这边${mid >= 24 ? '初一' : '除夕'}${clock(mid % 24)}`;
}
