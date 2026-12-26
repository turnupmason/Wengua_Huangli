/**
 * 搜事项时话里带的时间（「想明年五一前后结婚」「下周去旅游哪天好」）：说的是哪几天。选日子停到那一段，先答那几天行不行。
 * 只认时间，不管是什么事；认不出、说的那段已经过去，给 null，照旧从这个月看起。周从星期一算。
 */
import { toJian } from './fanti';
import { addDays, nextLunarDay, nextTerm, TERMS } from './searchDays';

export interface Span { from: string; to: string; /** 他说的那几个字 */ say: string }
const NUM = '[一二两三四五六七八九十]{1,3}|\\d{1,3}';
const n = (s: string): number => { if (/^\d+$/.test(s)) return Number(s); const t = s.replace('两', '二'), [a, b] = t.includes('十') ? t.split('十') : ['', t]; return (t.includes('十') ? (a ? CN.indexOf(a) : 1) * 10 : 0) + (b ? CN.indexOf(b) : 0); };
const CN = '零一二三四五六七八九';
const p2 = (x: number) => String(x).padStart(2, '0');
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const wd = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7; // 周一是 0
/** 公历定日的节：[说法, 月, 日, 连几天] */
const FEST: [RegExp, number, number, number][] = [
  [/元旦|新年第一天/, 1, 1, 3], [/情人节/, 2, 14, 1], [/妇女节|三八节/, 3, 8, 1], [/五一|劳动节/, 5, 1, 5], [/五二零|520/, 5, 20, 1], [/六一|儿童节/, 6, 1, 1], [/国庆|十一(?![月点号岁个天])/, 10, 1, 7], [/双十一/, 11, 11, 1], [/平安夜/, 12, 24, 1], [/圣诞/, 12, 25, 1], [/跨年/, 12, 31, 1],
];
/** 农历的节：[说法, 月, 日, 连几天] */
const LUNAR: [RegExp, number, number, number][] = [[/小年/, 12, 23, 2], [/除夕|年三十|大年三十/, 12, 30, 1], [/春节|过年|大年初一/, 1, 1, 7], [/元宵/, 1, 15, 1], [/端午/, 5, 5, 1], [/七夕/, 7, 7, 1], [/中元|七月半/, 7, 15, 1], [/中秋/, 8, 15, 1], [/重阳/, 9, 9, 1], [/腊八/, 12, 8, 1]];
/** 一段：[说法, 头月, 头日, 末月, 末日（0 是月底）] */
const PART: [RegExp, number, number, number, number][] = [
  [/开春|初春/, 2, 4, 3, 31], [/春天|春季|入春|来年春/, 3, 1, 5, 31], [/暑假/, 7, 1, 8, 31], [/夏天|夏季|入夏/, 6, 1, 8, 31], [/秋天|秋季|入秋/, 9, 1, 11, 30], [/年初|上半年头/, 1, 1, 1, 31], [/年中/, 6, 1, 7, 31], [/上半年/, 1, 1, 6, 30], [/下半年/, 7, 1, 12, 31], [/年底|年末/, 12, 1, 12, 31],
];

export function askSpan(q0: string, today: string): Span | null {
  const q = toJian(q0).replace(/\s+/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const y0 = Number(today.slice(0, 4)), noon = (d: string) => new Date(`${d}T12:00:00`);
  const ym = /(20\d\d)年?|(今年)|(明年|来年)|(后年)/.exec(q), y = ym ? (ym[1] ? Number(ym[1]) : y0 + (ym[2] ? 0 : ym[3] ? 1 : 2)) : undefined;
  const pre = ym?.[0] ?? '';
  const out = (from: string, to: string, say: string): Span | null => (!from || !to || to < today || to < from ? null : { from: from < today ? today : from, to, say: say.startsWith(pre) ? say : pre + say });
  /** 公历这一段，没说哪年的取往后头一回 */
  const at = (m1: number, d1: number, m2: number, d2: number, say: string) => {
    if (m1 < 1 || m1 > 12 || d1 > 31) return null;
    const mk = (yy: number): [string, string] => { const y2 = m2 < m1 ? yy + 1 : yy; return [`${yy}-${p2(m1)}-${p2(Math.min(d1, lastDay(yy, m1)))}`, `${y2}-${p2(m2)}-${p2(d2 ? Math.min(d2, lastDay(y2, m2)) : lastDay(y2, m2))}`]; };
    const [a, b] = y !== undefined ? mk(y) : mk(y0)[1] >= today ? mk(y0) : mk(y0 + 1);
    return out(a, b, say);
  };
  /** 一个日子（或节）带的「前后、之前、以后」 */
  const TAIL = '(前后|左右|附近|那几天|(?:之|以)?前(?!面)|(?:之|以)?后(?!面))?';
  const round = (d: string, len: number, tail: string | undefined, say: string) => {
    const end = addDays(d, len - 1), t = tail ?? '';
    return /前后|左右|附近|那几天/.test(t) ? out(addDays(d, -4), addDays(end, 4), say) : /前/.test(t) ? out(addDays(d, -30) > today ? addDays(d, -30) : today, addDays(d, -1), say) : /后/.test(t) ? out(addDays(d, len), addDays(end, 30), say) : out(d, end, say);
  };

  // 5月1日到7日、1月10号左右；只说几号的
  let m = new RegExp(`(${NUM})月(${NUM})[日号]?(?:到|至|-|—|~)(?:(${NUM})月)?(${NUM})[日号]?`).exec(q);
  if (m && !/农历|阴历/.test(q)) return at(n(m[1]), n(m[2]), n(m[3] ?? m[1]), n(m[4]), m[0]);
  m = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,2})月(\\d{1,2}|[一二三四五六七八九十]{1,3})[日号]?(?!月)${TAIL}`).exec(q) ?? new RegExp(`()(?:^|[^\\d./-])(\\d{1,2})[日号]${TAIL}`).exec(q);
  if (m && !/农历|阴历|初/.test(m[0] + q.slice(0, m.index))) {
    const d = n(m[2]), mo = m[1] ? n(m[1]) : Number(today.slice(5, 7)) + (d < Number(today.slice(8)) ? 1 : 0), yy = mo > 12 ? y0 + 1 : undefined, one = yy ? out(`${yy}-01-${p2(d)}`, `${yy}-01-${p2(d)}`, m[0]) : at(mo, d, mo, d, m[0]);
    return one && d <= 31 ? round(one.from, 1, m[3], m[0].replace(/^[^\d一二三四五六七八九十]/, '')) : null;
  }
  // 几天内、半个月内、三天后
  m = new RegExp(`(半|${NUM})个?(天|日|周(?![岁年末])|星期|礼拜|月)(?:之|以)?(内|里|后)`).exec(q);
  if (m) { const len = (m[1] === '半' ? 0.5 : n(m[1])) * (/天|日/.test(m[2]) ? 1 : m[2] === '月' ? 30 : 7); return m[3] === '后' ? out(addDays(today, len), addDays(today, len + 7), m[0]) : out(today, addDays(today, len), m[0]); }
  // 周
  m = /(下下|下|这|本)?个?(?:周|星期|礼拜)(末|[一二三四五六日天])(?![岁年])/.exec(q) ?? /(下下|下|这|本)个?(?:周|星期|礼拜)(?![岁年])()/.exec(q);
  if (m) {
    const mon = addDays(today, -wd(today) + (m[1] === '下下' ? 14 : m[1] === '下' || (!m[1] && m[2] === '末' && wd(today) === 6) /* 周日说「周末」，说的是下一个 */ ? 7 : 0));
    if (!m[2]) return out(mon, addDays(mon, 6), m[0]);
    const i = m[2] === '末' ? 5 : '一二三四五六日天'.indexOf(m[2]) % 7 + (m[2] === '天' ? 6 : 0), a = addDays(mon, i), b = m[2] === '末' ? addDays(a, 1) : a;
    return !m[1] && b < today ? out(addDays(a, 7), addDays(b, 7), m[0]) : out(a, b, m[0]);
  }
  // 这几天
  m = /大后天|今[天晚日]|明[天晚日]|后天|[这近]两天|[这近]几天|过几天|过两天/.exec(q);
  if (m) { const k = m[0], i = /大后天/.test(k) ? 3 : /^后天/.test(k) ? 2 : /^明/.test(k) ? 1 : 0; return /[两几]天/.test(k) ? out(addDays(today, /过/.test(k) ? 2 : 0), addDays(today, /过/.test(k) ? 7 : /两/.test(k) ? 2 : 5), k) : out(addDays(today, i), addDays(today, i), k); }
  // 年前、年后；农历整月
  const spring = (yy?: number) => nextLunarDay(noon(yy === undefined ? today : `${yy}-01-10`), 1, 1);
  if ((m = /(?:过|春节|新)?年前(?!后)|(?:过|新)?年后|节前(?!后)|节后/.exec(q)) && !/国庆|五一|中秋|端午|元旦|明年后|后年/.test(q)) { const s = spring(y); return /后/.test(m[0]) ? out(addDays(s, 5), addDays(s, 34), m[0]) : out(addDays(s, -35) > today ? addDays(s, -35) : today, addDays(s, -1), m[0]); }
  // 大写的双十一先认，免得当成十一
  for (const [re, mo, d, len] of [...FEST].sort((a, b) => Number(/双/.test(b[0].source)) - Number(/双/.test(a[0].source)))) if ((m = new RegExp(`(?:${re.source})(?:节|假期|放假)?${TAIL}`).exec(q)) && !/[二三]十一/.test(q)) { const one = at(mo, d, addDays(`2027-${p2(mo)}-${p2(d)}`, len - 1).slice(5, 7) === p2(mo) ? mo : mo + 1, d + len - 1, m[0]); return one && round(one.from <= today && one.to > one.from && one.from === today ? addDays(one.to, 1 - len) : one.from, len, m[1], m[0]); }
  for (const [re, mo, d, len] of LUNAR) if ((m = new RegExp(`(?:${re.source})(?:节|假期)?${TAIL}`).exec(q))) return round(nextLunarDay(noon(y !== undefined && y > y0 ? (mo === 12 ? `${y}-01-01` : `${y}-01-10`) : today), mo, d), len, m[1], m[0]);
  m = new RegExp(`(?:农历|阴历)?(正|冬|腊)月${'(初|底)?'}`).exec(q);
  if (m) { const mo = { 正: 1, 冬: 11, 腊: 12 }[m[1] as '正']!, a = nextLunarDay(noon(y !== undefined && y > y0 ? `${y}-01-01` : today), mo, 1), b = nextLunarDay(noon(y !== undefined && y > y0 ? `${y}-01-01` : today), mo, 30); return a > b ? out(today, b, m[0]) : out(a, b, m[0]); }
  m = new RegExp(`(${TERMS.join('|')})${TAIL}`).exec(q);
  if (m) return round(nextTerm(y !== undefined && y > y0 ? `${y}-01-01` : today, m[1]), 1, m[2], m[0]);
  // 月
  const third = (yy: number, mo: number, part: string | undefined, say: string) => { const a = `${yy}-${p2(mo)}-`; const [s, e] = !part ? [1, 0] : /初|上旬/.test(part) ? [1, 10] : /中/.test(part) ? [11, 20] : [21, 0]; return out(a + p2(s), a + p2(e || lastDay(yy, mo)), say); };
  const PARTS = '(初|上旬|中旬?|底|末|下旬)?';
  m = new RegExp(`(这个?|本|下下个?|下个?)月${PARTS}`).exec(q) ?? /()月(初|中|底|末)/.exec(q);
  if (m && !/\d月|[一二三四五六七八九十]月/.test(q)) {
    const k = /下下/.test(m[1]) ? 2 : /下/.test(m[1]) ? 1 : 0, mo0 = Number(today.slice(5, 7)) - 1 + k, r = third(y0 + Math.floor(mo0 / 12), (mo0 % 12) + 1, m[2], m[0]);
    if (r || m[1]) return /[底末]前/.test(q) && r ? { ...r, from: today, say: `${r.say}前` } : r;
    return third(y0 + Math.floor((mo0 + 1) / 12), ((mo0 + 1) % 12) + 1, m[2], m[0]); // 这个月的月初已经过了，说的是下个月的
  }
  m = new RegExp(`(${NUM})月?(?:份)?(?:到|至|-|~)(${NUM})月`).exec(q);
  if (m) return at(n(m[1]), 1, n(m[2]), 0, m[0]);
  m = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,2}|元)月份?${PARTS}((?:之|以)?[前后])?`).exec(q);
  if (m) {
    const mo = m[1] === '元' ? 1 : n(m[1]), one = at(mo, 1, mo, 0, m[0]);
    if (!one) return null;
    const yy = Number(one.to.slice(0, 4));
    if (m[3]) return /前/.test(m[3]) ? out(today, m[2] ? one.to : addDays(`${yy}-${p2(mo)}-01`, -1), m[0]) : out(m[2] ? addDays(one.to, 1) : one.from, addDays(one.to, 31), m[0]);
    return third(yy, mo, m[2], m[0]) ?? (y === undefined ? third(yy + 1, mo, m[2], m[0]) : null);
  }
  for (const [re, m1, d1, m2, d2] of PART) if ((m = re.exec(q))) return at(m1, d1, m2, d2, m[0]);
  if ((m = /冬天|冬季|入冬|寒假/.exec(q))) return /寒假/.test(m[0]) ? at(1, 15, 2, 20, m[0]) : at(12, 1, 2, 0, m[0]);
  return y !== undefined && !/本命/.test(q) ? out(`${y}-01-01`, `${y}-12-31`, pre) : null;
}
