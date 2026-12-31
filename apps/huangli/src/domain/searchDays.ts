/** 搜索里要写「下一次是几号」的几样：农历日、节气、日支。不带历法库（搜索词典另外下载，越小越好），都和历法库对过（tests/round40-2s）。 */
import years from './lunarYears.json';
import { dayGz } from './ganzhi';

const WEEK = '日一二三四五六';
/** 农历年：[正月初一, 闰几月（没有给 0）, 每月大小（1 是三十天）] */
const YEARS = years as unknown as Record<string, [string, number, string]>;
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[new Date(`${d}T12:00:00Z`).getUTCDay()]}）`;
/** 带年份的：过年前后「今年」「明年」说不清 */
export const ymdSay = (d: string) => `${d.slice(0, 4)}年${md(d)}`;
/** 话里写了几月几日（周几）、又不在今年的，补上是哪一年；前头已经写过那一年的不重写（盲审七 y54f-1）。哪一年由周几认出来，搜索的答话都从这里过。 */
export function sayYear(text: string, today: string): string {
  const y0 = Number(today.slice(0, 4)); let out = '', at = 0;
  for (const m of text.matchAll(/(\d{1,2})月(\d{1,2})日（周([日一二三四五六])/g)) {
    out += text.slice(at, m.index); at = m.index! + m[0].length;
    const y = [0, 1, 2, 3, 4, -1].map((n) => y0 + n).find((v) => { const d = new Date(Date.UTC(v, Number(m[1]) - 1, Number(m[2]))); return d.getUTCDate() === Number(m[2]) && WEEK[d.getUTCDay()] === m[3]; });
    if (y && y !== y0 && !/[\d年]$/.test(out) && !out.includes(`${y}年`)) out = out.replace(/(初[一二三四五六七八九十])?$/, `${y}年$1`); // 「2027年初四2月9日」
    out += m[0];
  }
  return out + text.slice(at);
}
/** 按钮指到哪天、哪月，字上写了几月却没写年份的，不在今年就补上 */
export const goYear = <T extends { href: string; label: string }>(l: T, today: string): T => { const y = /[?&](?:d|m)=(20\d\d)-/.exec(l.href)?.[1]; return !y || today.startsWith(y) || l.label.includes(`${y}年`) ? l : { ...l, label: l.label.replace(/(^|[^\d年])(\d{1,2}月)/, (_, a: string, b: string) => `${a}${y}年${b}`) }; };
/** 从 now 那天起（含当天）下一个农历 m 月 d 日，公历写法；m 给 0 是每个月，月给 12、日给 30 是除夕。闰月不算。表里没有的年份给空。
 * 不用浏览器自带的农历：它把 2027 年春节算成 2 月 7 日（实为 6 日）。 */
export function nextLunarDay(now: Date, m: number, d: number): string {
  const from = iso(now);
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const [first, leap, big] = YEARS[y] ?? [];
    if (!first) continue;
    let t = Date.parse(first);
    for (let i = 0; i < big!.length; i++) {
      const len = 29 + Number(big![i]);
      const mo = leap && i >= leap ? i : i + 1; // 闰月紧跟在本月后面，和本月同一个数
      const at = new Date(t + (Math.min(d, len) - 1) * 864e5).toISOString().slice(0, 10);
      if (at >= from && (!m || (mo === m && !(leap && i === leap)))) return at;
      t += len * 864e5;
    }
  }
  return '';
}
/** 下一个除夕：小月那年腊月没有三十，廿九就是除夕（2027 年 2 月 5 日），凡说到除夕、廿八廿九的都从这里取，不写死。 */
export function eveSay(now: Date): { say: string; short: boolean } {
  const at = nextLunarDay(now, 12, 30), d = lunarMD(at)?.[1];
  return { say: at ? `${ymdSay(at)}，腊月${d === 29 ? '廿九' : '三十'}` : '腊月最后一天', short: d === 29 };
}
/** 句子里的 {除夕}、{小月} 换成当年的 */
export const fillEve = (say: string, now: Date) => (say.includes('{') ? say.replace('{除夕}', () => eveSay(now).say).replace('{小月}', () => (eveSay(now).short ? '这个腊月没有三十，廿九就是除夕。' : '')) : say);
/** 这天是农历几月几日、是不是闰月（闰月和本月同一个数），从每年正月初一往后数。表里没有的给空。 */
export function lunarMD(day: string): [m: number, d: number, leap: boolean] | null {
  const y0 = Number(day.slice(0, 4));
  for (const y of [y0, y0 - 1]) {
    const [first, leap, big] = YEARS[y] ?? [];
    let left = first ? (Date.parse(day) - Date.parse(first)) / 864e5 : -1;
    for (let i = 0; left >= 0 && i < big!.length; i++) { const len = 29 + Number(big![i]); if (left < len) return [leap && i >= leap ? i : i + 1, left + 1, !!leap && i === leap]; left -= len; }
  }
  return null;
}
const NUM = '一二三四五六七八九十', MON = '正二三四五六七八九十冬腊';
/** 农历几月初几，平常的写法 */
export const lunarSay = (m: number, d: number, leap = false) => `${leap ? '闰' : ''}${MON[m - 1]}月${d < 11 ? `初${NUM[d - 1]}` : d < 20 ? `十${NUM[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${NUM[d - 21]}` : '三十'}`;
/** 这天起（含）下一个闰月：[哪一年, 闰几月, 初一是哪天] */
export function nextLeap(day: string): [number, number, string] | null {
  for (const [y, [first, leap, big]] of Object.entries(YEARS)) if (leap) {
    const at = addDays(first, [...big.slice(0, leap)].reduce((n, b) => n + 29 + Number(b), 0));
    if (addDays(at, 28 + Number(big[leap])) >= day) return [Number(y), leap, at];
  }
  return null;
}
/** 寿星公式的世纪数，从小寒排起，每月两个 */
const C = [5.4055, 20.12, 3.87, 18.73, 5.63, 20.646, 4.81, 20.1, 5.52, 21.04, 5.678, 21.37, 7.108, 22.83, 7.5, 23.13, 7.646, 23.042, 8.318, 23.438, 7.438, 22.36, 7.18, 21.94];
export const TERMS = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
/** shortcut: 寿星公式只对过 2024–2070 年（只差 2026 年雨水一天，写死），过了 2070 年要重对。 */
const termDay = (y: number, i: number) => {
  const n = y % 100, d = y === 2026 && i === 3 ? 18 : Math.floor(n * 0.2422 + C[i]) - Math.floor((i < 4 ? n - 1 : n) / 4);
  return `${y}-${String((i >> 1) + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
/** 从 from 起（含当天）下一个这个节气，北京时间的日期 */
export const nextTerm = (from: string, name: string): string => {
  const i = TERMS.indexOf(name), y = Number(from.slice(0, 4));
  return [y, y + 1].map((v) => termDay(v, i)).find((d) => d >= from)!;
};
/** 从 from 起（含当天）合条件的头 n 天 */
export function nextDays(from: string, n: number, ok: (gz: string, d: string) => boolean): string[] {
  const out: string[] = [];
  for (let i = 0; i < 400 && out.length < n; i++) { const d = addDays(from, i); if (ok(dayGz(d), d)) out.push(d); }
  return out;
}
/** 天赦：春戊寅、夏甲午、秋戊申、冬甲子，四季从立春、立夏、立秋、立冬算（《协纪辨方书》卷五） */
export const isTianshe = (gz: string, d: string): boolean => {
  const y = Number(d.slice(0, 4)), s = [2, 8, 14, 20].filter((i) => termDay(y, i) <= d).length;
  return gz === ['甲子', '戊寅', '甲午', '戊申', '甲子'][s];
};
