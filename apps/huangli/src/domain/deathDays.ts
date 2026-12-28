/**
 * 「姥姥12月25号走的 头七哪天」：头七到七七、百日、周年是从过世那天数出来的固定日子，直接报哪天，不去挑吉日。
 * 算法同做七排期（zuoqi.ts：过世当天算第一天；周年按农历）；这里不带历法库，和它逐日对过（tests/round68-roles.test.ts）。
 */
import { GONE } from './askRole';
import { pauses } from './plainTalk';
import { addDays, lunarMD, md, nextLunarDay } from './searchDays';
import { n } from './spanParts';
import { NAMES } from './zuoqiLabels';

const DEAD = /走|去世|过世|离世|逝世|病逝|往生|仙逝|没[了的]|不在/, NUM = '[\\d一二三四五六七八九十]{1,3}';
const yearSaid = (s: string, today: string): number => { const y = /20\d\d(?=年|[./-])/.exec(s)?.[0], k = ['今年', '去年', '前年'].findIndex((w) => s.includes(w)); return y ? Number(y) : k < 0 ? 0 : Number(today.slice(0, 4)) - k; };
/** 已经过去的那天：往回找最近的一个（「12月25号」是前两天，不是明年） */
export function pastDay(s: string, today: string): string {
  const back = (ok: (d: string) => boolean, days = 800) => { for (let i = 0, d = today; i < days; i++, d = addDays(d, -1)) if (ok(d)) return d; return ''; };
  const near = ['今天', '昨天', '前天', '大前天'].findIndex((w) => new RegExp(`${w === '前天' ? '(?:^|[^大])' : ''}${w}`).test(s) || (w === '今天' && /今[早晚]|刚刚?走/.test(s)) || (w === '昨天' && /昨[晚夜]/.test(s)));
  if (near >= 0) return addDays(today, -near);
  const wk = /(上个?|这个?)?(?:周|星期|礼拜)([一二三四五六日天])/.exec(s);
  if (wk) { const i = Math.min(6, '一二三四五六日天'.indexOf(wk[2])), dow = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7, mon = addDays(today, -dow(today)); return /上/.test(wk[1] ?? '') ? addDays(mon, i - 7) : back((d) => dow(d) === i, 7); }
  const l = new RegExp(`(?:(农历|阴历|旧历)的?(${NUM})|(正|冬|腊)|(${NUM}))月(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|${NUM})`).exec(s);
  if (l && (l[1] || l[3] || /初|廿/.test(l[5]))) {
    const m = l[3] ? { 正: 1, 冬: 11, 腊: 12 }[l[3] as '正']! : n(l[2] ?? l[4]), d = n(l[5].replace('初', '').replace(/^廿$/, '二十').replace(/^廿/, '二十'));
    const y0 = yearSaid(s, today), ly = (x: string) => Number(x.slice(0, 4)) - Number(m > 10 && x.slice(5, 7) < '03'); // 腊月里的多半已经到了下一个公历年
    return back((x) => { const y = lunarMD(x); return y?.[0] === m && y[1] === d && (!y0 || ly(x) === y0); }, y0 ? 1500 : 400);
  }
  const g = new RegExp(`(${NUM})月(${NUM})|(?:^|\\D)(\\d{1,2})[./](\\d{1,2})(?!\\d)`).exec(s);
  if (g) { const y = yearSaid(s, today) || '', tail = `-${String(n(g[1] ?? g[3])).padStart(2, '0')}-${String(n(g[2] ?? g[4])).padStart(2, '0')}`; return y ? (Number.isNaN(Date.parse(y + tail)) || y + tail > today ? '' : y + tail) : back((d) => d.endsWith(tail)); }
  const h = new RegExp(`(${NUM})[号日]`).exec(s);
  return h ? back((d) => Number(d.slice(8)) === n(h[1]), 62) : '';
}
/** 农历满 k 年的那天 */
const lunarYears = (death: string, k: number): string => { const x = lunarMD(death); let d = death; for (let i = 0; x && i < k; i++) d = nextLunarDay(new Date(`${addDays(d, 300)}T12:00:00`), x[0], x[1]); return x ? d : ''; };
export const deathDay = (death: string, label: string): string => { const i = NAMES.indexOf(label); return i >= 0 ? addDays(death, i * 7 + 6) : label === '百日' ? addDays(death, 99) : lunarYears(death, label === '三周年' ? 3 : 1); };
/** 下一个忌日 */
const nextJi = (death: string, today: string): string => { const x = lunarMD(death), one = addDays(death, 300); return x ? nextLunarDay(new Date(`${one > today ? one : today}T12:00:00`), x[0], x[1]) : ''; };
/** 话里问的是哪几次 */
const which = (s: string): string[] => {
  const xs = s.match(/头七|二七|三七|四七|五七|六七|七七|[尾满断]七|百[日天]|一百天|三周年|三年祭|(?:一)?周年|对年|忌日/g)?.map((x) => (/[尾满断]七/.test(x) ? '七七' : /百/.test(x) ? '百日' : /三周年|三年/.test(x) ? '三周年' : /周年|对年/.test(x) ? '周年' : x)) ?? [];
  return xs.length ? [...new Set(xs)] : /做七|烧七|七期|哪几个七/.test(s) ? NAMES : [];
};
/** 说了哪天过世、问头七这些是哪天的：一句话答完；没说全的给空。 */
export function deathAsk(q: string, today: string): { say: string; days: string[] } | null {
  const s = pauses(q), xs = DEAD.test(s) ? which(s) : [];
  if (!xs.length || !new RegExp(`${DEAD.source}`).test(s) || /宝宝|孩子满|满月/.test(s)) return null;
  const at = s.search(new RegExp(`(?:${DEAD.source})`)), death = pastDay(s.slice(0, at + 1), today) || (GONE.test(s) ? '' : pastDay(s.slice(at).replace(/头七|[一二三四五六七]七|百日|一?百天|[一三]周年/g, ''), today));
  if (!death) return null;
  const out = xs.map((w) => ({ w, d: w === '忌日' ? nextJi(death, today) : deathDay(death, w) })).filter((x) => x.d), yr = (d: string) => Number(d.slice(0, 4)) - Number(today.slice(0, 4)), short = (d: string) => `${{ '0': '', '1': '明年', '-1': '去年' }[yr(d)] ?? `${d.slice(0, 4)}年`}${md(d)}`;
  if (!out.length) return null;
  const seven = out.some((x) => /七|百/.test(x.w)), ji = out.find((x) => x.w === '周年' && x.d < today);
  return {
    days: out.map((x) => x.d),
    say: `${out.map((x) => `${x.w}是${short(x.d)}${x.d < today ? '，已经过了' : x.d === today ? '，就是今天' : ''}`).join('；')}${ji ? `，下一个忌日是${short(nextJi(death, today))}` : ''}。${seven ? `从${short(death).replace(/（.*/, '')}过世当天算第一天，日子是定的，不用另挑；有的地方从第二天数起，先问问家里长辈。` : '按农历过世那天算，日子是定的，不用另挑。'}`,
  };
}
