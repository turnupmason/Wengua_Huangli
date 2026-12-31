/** 只有这几天能办的：点到凶日时，和哪几天一起比先后（N30-2、N25-2）。 */
import { isGood, tierOf, type AlmanacJudgedData as Day } from './almanacShared';
import { fixedDay, folkGo } from './calendarShare';
import { qingNear } from './familyDays';
import { MONTH_OFF, offSlot } from './plain';
import { mdOf, plus, weekOf } from './familyDays';
import type { Holiday } from './holidayTables';

/** 看过的不止一天就比这几天；头一回点的，在放假里比整个假期，在周末比这两天。都不是给 null。open：只认办得成的日子（领证要民政局上班的，14g-B）；剩不到两天就不比。 */
export function fewDays(sel: string, seen: string[], hol: (d: string) => Holiday | null | undefined, today: string, open?: (d: string) => boolean): { say: string; days: string[]; long?: true } | null {
  const off = (d: string) => !!hol(d) && !hol(d)!.work;
  const span = [sel];
  if (off(sel)) { while (span.length < 10 && off(plus(span[0], -1))) span.unshift(plus(span[0], -1)); while (span.length < 10 && off(plus(span[span.length - 1], 1))) span.push(plus(span[span.length - 1], 1)); }
  const days = span.filter((d) => d >= today), mine = [...new Set([...seen, sel])].filter((d) => d >= today && (!open || open(d))).sort();
  if (!open && days.length > 2 && mine.every((d) => days.includes(d))) return { say: `${hol(days[days.length - 1])!.name.replace(/(节|假期)$/, '').replace(/劳动节?/, '五一')}这 ${days.length} 天`, days, long: true };
  if (mine.length > 1) return { say: mine.length < 8 ? `看过的这 ${mine.length} 天` : '最近看过的 8 天' /* 只比最近 8 天，不说成全部（盲审六 x06f-4） */, days: mine.slice(-8) };
  if (open) return null;
  const w = weekOf(sel), two = w === '周六' ? [sel, plus(sel, 1)] : w === '周日' ? [plus(sel, -1), sel] : [];
  return two.length && two[0] >= today ? { say: '这个周末两天', days: two } : null;
}
/** 照习俗去的日子叫什么（清明立碑、初一拜神、清明前后扫墓）：等级是给另外择日的人看的。本来就是好日子的、不是的给空。 */
export const folkName = (ev: string, d: Day): string => (isGood(d) ? '' : fixedDay(d.cautions).slice(3) || qingNear(ev, d.date));
/** 圈的几天里有照习俗去的日子：先说那天照常办，再说想错开的选哪天（盲审七 y11m-1：清明排在「诸事不宜」后面，还写「其余的都不宜」）。list 已排好先后；没有这样的日子给空。 */
export function folkLead(ev: string, list: Day[], name = (d: string) => mdOf(d)): string {
  const on = list.filter((d) => folkName(ev, d)), set = on.filter((d) => fixedDay(d.cautions)), first = set.length ? set : on.slice(0, 1);
  if (!first.length) return '';
  const near = on.filter((d) => !first.includes(d)).map((d) => d.date).sort().map(name), rest = list.filter((d) => !on.includes(d)), best = rest[0];
  return `${first.map((d) => `${name(d.date)}${set.length ? '是' : '在'}${folkName(ev, d)}`).join('，')}，${ev === 'kaiye' ? '老店年后开门，' : ''}${folkGo(ev, folkName(ev, first[0]))}，不用另挑。${near.length ? `${near.join('、')}也在清明前后，照样能去。` : ''}${!best ? '' : `${ev === 'kaiye' ? '新店头一次开张的，' : ev === 'gaizang' ? '要迁坟的，' : '想错开的，'}${/凶/.test(tierOf(best)) ? `${/^(kaiye|gaizang)$/.test(ev) ? '这几天都' /* 照习俗那天也不是给他们的 */ : rest.length > 1 ? '别的几天' : name(best.date)}不算好。` : `选${name(best.date)}${tierOf(best) === '平' ? '，不好不坏，能用' : `，${tierOf(best)}`}。`}`}`;
}
const books = (d: Day) => [d.zonghe?.yes.length ?? 0, d.zonghe?.no.length ?? 0];
/** 这几天是不是都不在新娘的大利月里（行嫁月表）；有一天不是的给空。不写对谁不利（r14h-1）。 */
export function sharedSpan(ds: Day[]): string {
  const s = ds.map((d) => d.zonghe?.why.map((w) => /^这个月（节气月\S+?月）对\S+?不利/.exec(w)?.[0]).find(Boolean) ?? '');
  return s.length > 1 && s[0] && s.every((x) => x === s[0]) ? MONTH_OFF : '';
}
/** 同一等的两天，轻的那天轻在哪：先数几部书（N25f-1：10 月 1 日为什么不如 5 日）。数不出差别的给空。 */
export function versus(best: Day, d: Day, name = mdOf(d.date)): string {
  const [y, n] = books(d), [by, bn] = books(best);
  return by > y ? `${by} 部书说可以，${name}${y ? `只有 ${y} 部` : '一部也没有'}` : bn < n ? `${bn ? `说不宜的书只有 ${bn} 部` : '没有一部书说不宜'}，${name}有 ${n} 部` : '';
}
/** 几天比一比的每一行：先说几部书怎么说，再说这天自己的事；大家都有的那条（sharedSpan）上面说过，不重复。 */
export function eachWhy(d: Day, reason: string, shared: string): string {
  const off = offSlot(d) ? 1 : 0, [y, n0] = books(d), n = n0 - off, also = /(?:^|；)((?:《[^》]+》)+|\d+ 部书)也说不宜(?=；|$)/.exec(reason)?.[1] ?? '', all = /^\d/.test(also) || also.split('》').length - 1 === n;
  // 几部、哪几部合在一处说，不再「2 部说不宜；《甲》《乙》也说不宜」让人数成四部；每行都写数（盲审六 x33m-L11）
  const own = reason.split('；').filter((x) => (!shared || !x.includes(shared.slice(0, 8))) && x !== '说不宜的书更多' && !(all && x === `${also}也说不宜`)).join('；');
  return [!/部书|古书都/.test(own) && y + n0 ? `${y ? `${y} 部书说可以` : '没有书说可以'}${n ? `，${n} 部说不宜${all && also.startsWith('《') ? `（${also}）` : ''}` : ''}${off ? '，1 部没把这天列进吉日' : ''}` : '', own].filter(Boolean).join('；');
}
/** 相对轻的那天：正面冲到自己的，刚说过「最要避开」，不当里面相对好的（N32-10）；大凶的不说「轻一点」（N32-13）。list 已排好先后。 */
export const lightest = (list: Day[]) => list.find((d) => !d.zonghe?.xz?.veto.length && !d.zonghe?.why.some((w) => /^这天冲.*的生肖/.test(w)) /* 只选了生肖的没有 veto：下面写着「不选这天」，上面别推它（盲审三 t04f-3） */ && tierOf(d) !== '大凶');
/**
 * 「国庆这 7 天都不算好，非办不可的，10月5日（周二）相对轻一点（凶）：5 部书说可以，这天只有 3 部。」
 * list 已排好先后；sel 是点着的那天（没点的给空）；why 是数书数不出差别时的说法；lead：点着的那天自己的原因，上面刚说过的那一段不再说一遍。
 */
export function fewCompare(say: string, list: Day[], first: string, sel: string, why: string, lead = ''): string {
  const best = lightest(list);
  if (!best) return `${say}都不合适。`;
  const day = `${mdOf(best.date)}（${weekOf(best.date)}）`, bad = /凶/.test(tierOf(best)), shared = bad ? sharedSpan(list) : '';
  const other = list.find((d) => d.date === (sel && sel !== best.date ? sel : first)), vs = other && other !== best && tierOf(other) === tierOf(best) ? versus(best, other, other.date === sel ? '这天' : undefined) : '';
  const tail = vs || why;
  return `${bad ? `${say}${shared && !lead.includes(shared.slice(0, 8)) ? '都不在新娘的大利月里，' : ''}都不算好，非办不可的，${day}相对轻一点（${tierOf(best)}）` : `${say}里相对好的是${day}，${tierOf(best)}`}${tail ? `：${tail}` : ''}。`;
}
