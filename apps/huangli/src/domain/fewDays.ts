/** 只有这几天能办的：点到凶日时，和哪几天一起比先后（N30-2、N25-2）。 */
import { plus, weekOf } from './familyDays';
import type { Holiday } from './holidayTables';

/** 看过的不止一天就比这几天；头一回点的，在放假里比整个假期，在周末比这两天。都不是给 null。 */
export function fewDays(sel: string, seen: string[], hol: (d: string) => Holiday | null | undefined, today: string): { say: string; days: string[]; long?: true } | null {
  const off = (d: string) => !!hol(d) && !hol(d)!.work;
  const span = [sel];
  if (off(sel)) { while (span.length < 10 && off(plus(span[0], -1))) span.unshift(plus(span[0], -1)); while (span.length < 10 && off(plus(span[span.length - 1], 1))) span.push(plus(span[span.length - 1], 1)); }
  const days = span.filter((d) => d >= today), mine = [...new Set([...seen, sel])].filter((d) => d >= today).sort();
  if (days.length > 2 && mine.every((d) => days.includes(d))) return { say: `${hol(days[days.length - 1])!.name.replace(/(节|假期)$/, '')}这 ${days.length} 天`, days, long: true };
  if (mine.length > 1) return { say: `看过的这 ${mine.length} 天`, days: mine.slice(-8) };
  const w = weekOf(sel), two = w === '周六' ? [sel, plus(sel, 1)] : w === '周日' ? [plus(sel, -1), sel] : [];
  return two.length && two[0] >= today ? { say: '这个周末两天', days: two } : null;
}
