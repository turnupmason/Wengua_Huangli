/** 人在国外、家里人在国内的，电话几点打、国内几点跨年（30 天验收 N33-2、3，N34-6：悉尼早上 8 点响，国内才 5 点）。差一小时以内的不说。 */
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
/** 这边比国内快几小时（慢的是负数），夏令时按那一天算；认不出的、差得不到 hide 的给 0。hide：平常差一小时以内不说；过年那张单子要写准几点，给 0（东京零点跨年是国内 23 点）。 */
export function aheadOf(date: string, tz = zone(), hide = 1): number {
  if (!tz || /^(UTC|GMT|Etc)/.test(tz)) return 0;
  try {
    const at = Date.parse(`${date}T04:00:00Z`); // 国内正午
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
    const h = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - at) / 3600000 - 8;
    return Math.abs(h) <= hide ? 0 : h;
  } catch { return 0; }
}
/** 从欧美除夕那天动身，到国内多半已经是初一，不说「赶着回家的选这天」（盲审 s18）。 */
export const eveLate = (date: string, tz?: string): boolean => aheadOf(date, tz) <= -5;
export const EVE_LATE = '回国到家多半是初一';
export const clock = (h: number) => `${h < 6 ? '凌晨' : h < 9 ? '早上' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'} ${h < 1 ? 12 : h < 13 ? Math.floor(h) : Math.floor(h) - 12} 点${h % 1 ? '半' : ''}`;
const gapSay = (h: number) => { const n = Math.abs(h); return `国内比这边${h < 0 ? '早' : '晚'} ${Math.floor(n)} ${n % 1 ? '个半' : ''}小时`; };
/** 国内那天早上 8 点到晚上 9 点，落在这边：前一天还是当天（n）、几点起（at）、过了几点就算晚（end）。 */
const slot = (h: number) => (h > 0 ? { n: 0, at: 8 + h, end: 24, say: `${clock(8 + h)}以后` } : 21 + h >= 10 /* 只剩一早那一小时的，不如头天晚上打 */ ? { n: 0, at: Math.max(8, 8 + h), end: 21 + h, say: `${clock(21 + h)}前` } : { n: -1, at: 32 + h, end: 24, say: `${clock(32 + h)}以后` });
/** 国内早上 8 点到晚上 9 点打过去，合这边几点。不带句号；不用换算的给空。 */
export function callHome(date: string, tz?: string, hide?: number): string {
  const h = aheadOf(date, tz, hide);
  if (!h) return '';
  const s = slot(h);
  return `${gapSay(h)}，家里人在国内的，这边${s.n ? `前一天${s.say}打，那边正是当天；当天${clock(21 + h)}前打也来得及` : `${s.say}打`}`;
}
/** 下次给家里打电话（32h：人在国外的一位说只能加一样，就要这个）。who：给谁；why：为的哪天；eve：除夕，照年夜饭、零点挑钟点。 */
export interface CallFor { who: string; why: string; date: string; ask: string; eve?: true; birth?: true }
export interface Call extends CallFor { /** 这边哪天、几点起 */ on: string; at: number; /** 「下午 5 点以后」 */ clock: string; /** 「那时国内是4月14日早上 8 点，妈妈的农历生日」 */ there: string }
/** 几件里最近的一件，换成这边的钟点；这边和国内不差钟点的没有（hide 给 -1 的照给）。hour：这边现在几点，今天已经打晚了的不算。 */
export function nextCall(xs: CallFor[], today: string, hour: number, tz?: string, hide = 1): Call | undefined {
  return xs.flatMap((x): (Call & { end: number })[] => {
    const h = aheadOf(x.date, tz, hide);
    if (!h && hide >= 0) return [];
    const meal = 18 + h, mid = 24 + h, s = slot(h);
    const eve = !x.eve ? undefined : meal >= 7 && meal < 23 ? { at: meal, end: 24, clock: `${clock(meal)}以后`, there: '那时国内是除夕傍晚 6 点，正吃年夜饭' } : mid >= 7 && mid < 24 ? { at: mid, end: mid + 1 /* 过了那一个钟头就是下一回：到了中午还写「下次…上午 11 点」（盲审三 t19m-M1） */, clock: clock(mid), there: '那时国内正好零点，一起跨年' } : undefined;
    const on = new Date(Date.parse(x.date) + (eve ? 0 : s.n) * 864e5).toISOString().slice(0, 10), md = `${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日`;
    return [{ ...x, on, ...(eve ?? { at: s.at, end: s.end, clock: s.say, there: s.end < 24 ? `${gapSay(h)}，再晚那边就睡了` : `那时国内是${md}早上 8 点，${x.why}` }) }];
  }).filter((x) => x.on > today || (x.on === today && hour < x.end)).sort((a, b) => a.on.localeCompare(b.on) || a.at - b.at)[0];
}
/** 生日当天，那边已经夜里了的：先发条消息，想说话的几点再打；国内天亮了的（北美晚上）补一个。还来得及打的、不差钟点的给空。hour：这边现在几点。 */
export function lateCall(date: string, hour: number, tz?: string): { say: string; note: string } | undefined {
  const h = aheadOf(date, tz), dawn = 32 + h;
  if (h >= 0 || hour < 21 + h) return undefined;
  if (dawn <= 21 && hour >= dawn) return { say: '那边天亮了，补个电话', note: '国内已经是第二天早上，昨晚没打的，现在打正好' };
  // 国内已经过了零点（多伦多除夕中午）：生日刚过，不说「今晚打还赶得上」（盲审三 t19m-M2）
  if (hour - h >= 24) return { say: '那边已经是第二天，发条消息补一句', note: `国内已经是第二天，生日刚过，先发条消息补一句；想说话的，${dawn <= 21 ? `今天${clock(dawn)}以后` : `明天${slot(h).say}`}打，那边是第二天早上` };
  return { say: '那边夜里了，先发条消息', note: `国内已经夜里了，先发条消息说句生日快乐；想说话的，${dawn <= 21 ? `今天${clock(dawn)}以后` : `明天${slot(h).say}`}打` };
}
/** 生日那通电话，当天首页那行怎么写（N34i-1：过了合适的钟点还叫人「下午 1 点前打」）。today 是该打的那天，或者就是生日。 */
export function birthLine(x: { who: string; date: string }, today: string, hour: number, tz?: string): { say: string; note?: string } {
  const s = slot(aheadOf(x.date, tz)), late = today === x.date ? lateCall(x.date, hour, tz) : undefined;
  if (today < x.date) return { say: `给${x.who}打生日电话，${hour >= s.at ? '现在正好' : s.say}` }; // 北美：国内已经是正日子，这边还是前一天
  return late ? { say: `${x.who}生日，${late.say}`, note: `${late.note}。` } : { say: `${x.who}生日，${s.n ? `${clock(21 + aheadOf(x.date, tz))}前` : s.say}打电话` };
}
/** 除夕：国内开饭、跨年是这边几点。 */
export function eveHome(date: string, tz?: string, hide?: number): string {
  const h = aheadOf(date, tz, hide);
  if (!h) return '';
  const meal = 18 + h, mid = 24 + h;
  return `${meal >= 7 && meal < 23 ? `国内傍晚 6 点吃年夜饭，是这边${clock(meal)}；` : ''}国内零点，是这边${mid >= 24 ? '初一' : '除夕'}${clock(mid % 24)}`;
}
/** 平常哪天给家里打个电话（r08h-3：「你中午 12 点，那边晚上 8 点」）。at：这边几点；date、there：国内那时是哪天、几点，发给家里人看的就写这个。 */
export interface Talk { at: number; say: string; date: string; there: string }
/** 先挑国内吃过晚饭，再挑国内中午、上午；国内早上 9 点到晚上 9 点、这边早上 8 点到晚上 9 点都醒着。after：这边过了几点的不算。不差钟点的、今天来不及的给空。 */
export function talkAt(date: string, after = -1, tz?: string): Talk | undefined {
  const h = aheadOf(date, tz);
  if (!h) return undefined;
  const t = [20, 19, 18, 12, 11, 10, 17, 16, 15, 14, 13, 9, 21].find((x) => { const at = (x + h + 48) % 24; return at >= 8 && at <= 21 && at > after; });
  if (t === undefined) return undefined;
  const at = (t + h + 48) % 24, next = at - h >= 24;
  return { at, say: `你${clock(at)}，那边${next ? '第二天' : ''}${clock(t)}`, date: new Date(Date.parse(date) + (next ? 864e5 : 0)).toISOString().slice(0, 10), there: clock(t) };
}
