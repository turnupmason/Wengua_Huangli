/** 只问一个日子换算的：「1992年八月初六」「2028年正月初一」「闰五月初一」。写明了哪年就照那年换，已经过去的只答换算；没有的日子直说（盲审五 w49f-1）。和「填生日 › 农历」同一份换算。 */
import { dayCn, lunarOf, lunarToSolar, MON_CN, monthDays } from './lunarLite';
import { addDays, iso, md, ymdSay } from './searchDays';
import type { Asked } from './searchAsk';

const N = '一二三四五六七八九十', num = (s: string): number => (/^\d+$/.test(s) ? Number(s) : s === '正' ? 1 : s === '冬' ? 11 : s === '腊' ? 12 : ((x) => (x.includes('十') ? (x.startsWith('十') ? 10 : (N.indexOf(x[0]!) + 1) * 10) + (x.endsWith('十') ? 0 : N.indexOf(x[x.length - 1]!) + 1) : N.indexOf(x) + 1))(s.replace('初', '').replace('廿', '二十').replace(/^二十十$/, '二十')));
const Q = /^(?:我是?|他是?|她是?)?(农历|阴历|旧历|公历|阳历|新历)?(?:(1[6-9]\d\d|2\d\d\d)年?|([3-9]\d|[0-2]\d)年|(去|今|明|后)年)?的?(农历|阴历|旧历|公历|阳历|新历)?的?(闰)?(正|冬|腊|十[一二]?|[一二三四五六七八九]|\d{1,2})(?:月|[./-](?=\d))(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|[二三]?十[一二三四五六七八九]?|\d{1,2}|[一二三四五六七八九])([日号])?(?:出生的?|生的?|那[一]?天|当天|是|的|换算?|成|换成|公历|阳历|农历|阴历|生日|几月几[号日]|几月|几[号日]|哪[一]?天|什么日子|星期几|周几|礼拜几|多少)*[？?。]?$/;
export function yearDay(q0: string, now: Date): Asked | null {
  const q = q0.replace(/\s+/g, '').replace(/[一二三四五六七八九〇零]{4}(?=年)/, (x) => [...x].map((c) => (/[〇零]/.test(c) ? 0 : N.indexOf(c) + 1)).join('')), m = Q.exec(q);
  if (!m) return null;
  const today = iso(now), y0 = Number(today.slice(0, 4)), [, c1, full, two, rel, c2, leap, mon, day, unit] = m, cal = c1 ?? c2, mo = num(mon!), d = num(day!);
  const y = full ? Number(full) : two ? Number(two) + (Number(two) + 2000 > y0 ? 1900 : 2000) : rel ? y0 + { 去: -1, 今: 0, 明: 1, 后: 2 }[rel as '今']! : 0;
  const moon = /[农阴旧]/.test(cal ?? '') || (!cal && !unit && (!!leap || /[正冬腊]/.test(mon!) || /[初廿]/.test(day!) || (mon === '八' && day === '十五') || (!/\d/.test(mon!) && mon === day)));
  const go = (at: string) => [{ href: at === today ? '#/today' : `#/today?d=${at}`, label: `看${md(at)}的宜忌和时辰` }], more = (at: string) => (at < today ? '' : '宜什么、忌什么、几点好，点下面看。');
  if (!moon) {
    // 没写年份的公历日子，原来那句就好；中文数字没写「号」的，两种都说（盲审五 w27m-10）
    const bare = !cal && !unit && !/\d/.test(mon! + day!), yy = y || y0 + Number(`${y0}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` < today);
    if ((!y && !bare) || mo < 1 || mo > 12 || d < 1) return y && mo > 12 ? { say: `一年只有十二个月，没有${mo}月。改对了再搜。`, go: [] } : null;
    const len = new Date(Date.UTC(yy, mo, 0)).getUTCDate();
    if (d > len) return y ? { say: `${yy}年${mo}月只有${len}天，没有${d}日。改对了再搜。`, go: [] } : null;
    const at = `${yy}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (yy < 1901 || yy > 2099) return { say: `这里只能换1901年到2099年的，${yy}年的算不了。`, go: [] };
    const l = lunarOf(at), base = `${ymdSay(at)}，农历${l.m < 0 ? '闰' : ''}${MON_CN[Math.abs(l.m) - 1]}月${dayCn(l.d)}。`;
    if (!bare) return at < today || !/^20/.test(String(yy)) ? { say: base, go: go(at) } : null;
    const ly = y || lunarOf(today).y, other = [ly, ly + 1].filter((v) => d <= monthDays(v, mo)).map((v) => lunarToSolar(v, mo, d)).find((v) => y || v >= today);
    return { say: `按公历是${base}${other ? `说的是农历${MON_CN[mo - 1]}月${dayCn(d)}，就是${ymdSay(other)}。` : ''}${more(at)}`, go: [...go(at), ...(other ? go(other) : [])] };
  }
  if (!y && !leap) return null; // 没写年份的农历日子，原来那句就好
  if (y && (y < 1900 || y > 2099)) return { say: `这里只能换1900年到2099年的，${y}年的算不了。`, go: [] };
  if (mo < 1 || mo > 12 || d < 1 || d > 30) return { say: mo > 12 ? `一年只有十二个月，没有${mo}月。改对了再搜。` : '农历一个月最多三十天，没有这一天。改对了再搜。', go: [] };
  const name = `${leap ? '闰' : ''}${MON_CN[mo - 1]}月`, k = leap ? -mo : mo, has = (v: number) => monthDays(v, k) > 0;
  const yy = y || Array.from({ length: 60 }, (_, i) => y0 - 1 + i).find((v) => v < 2100 && has(v) && lunarToSolar(v, k, Math.min(d, monthDays(v, k))) >= today) || 0;
  if (!yy) return null;
  if (!has(yy)) { const nx = Array.from({ length: 60 }, (_, i) => yy + 1 + i).find((v) => v < 2100 && has(v)); return { say: `农历${yy}年没有${name}。${nx ? `往后有${name}的，最近是${nx}年。` : ''}`, go: [] }; }
  const len = monthDays(yy, k), last = lunarToSolar(yy, k, len);
  if (d > len) { const e = y && k === 12 ? addDays(lunarToSolar(y, 1, 1), -1) : ''; return { say: `农历${yy}年${name}只有${len}天，没有三十；最后一天是${dayCn(len)}，公历${ymdSay(last)}${k === 12 ? '，那天就是除夕' : ''}。${e ? `要问公历${y}年初的除夕，是${ymdSay(e)}。` : ''}`, go: [...go(last), ...(e ? go(e) : [])] }; }
  const at = lunarToSolar(yy, k, d), prev = y && !at.startsWith(String(y)) && d <= monthDays(y - 1, k) ? lunarToSolar(y - 1, k, d) : '';
  return { say: `农历${yy}年${name}${dayCn(d)}是公历${ymdSay(at)}。${prev.startsWith(String(y)) ? `要问公历${y}年里的那个${name}${dayCn(d)}，是${ymdSay(prev)}。` : ''}${more(at)}`, go: [...go(at), ...(prev.startsWith(String(y)) ? go(prev) : [])] };
}
