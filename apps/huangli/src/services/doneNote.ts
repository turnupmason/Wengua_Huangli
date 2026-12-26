/** 办过的事一回写一句（查出来多少、做了什么）：只存本机（keep.ts 标着 near），不进网址；只有钓鱼那句，下回前一晚的提醒带出来（r39j 只加一样）。 */
import { isOp } from '../domain/after';
import { cutSaid, fieldHelp } from '../domain/fieldHelp';
import { doneDates, type DoneItem } from './homeLine';
import { daysTo } from './picked';

export const NOTE_KEY = 'huangli.donenote.v1', NOTE_MAX = 40;
type Run = { name: string; event?: string; date: string };
export const readNotes = (): Record<string, string> => { try { const x: unknown = JSON.parse(localStorage.getItem(NOTE_KEY) ?? '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, string>) : {}; } catch { return {}; } };
/** 写一句；清空就去掉。存不上给 false。 */
export const keepNote = (k: string, v: string): boolean => {
  const { [k]: _, ...rest } = readNotes();
  try { localStorage.setItem(NOTE_KEY, JSON.stringify(v.trim() ? { ...rest, [k]: cutSaid(v, NOTE_MAX) } : rest)); return true; } catch { return false; }
};
const RENO = /^(zhuangxiu|anmen|anzao)$/;
/** 和它是一串的：手术后的复查、同一样看了几回的、装修后面装门安灶。 */
export const sameRun = (x: Run, y: Run): boolean =>
  y.date !== x.date && !!x.event && ((x.event === y.event && (x.name === y.name || x.event === 'diaoyu' /* 钓鱼、海钓算一样 */ || (isOp(x) && /复查|复诊/.test(y.name) && y.date > x.date))) || (x.event === 'zhuangxiu' && RENO.test(y.event ?? '') && y.date > x.date)) && Math.abs(daysTo(y.date, x.date)) <= 400;
/** 查出一个数来的：复查、体检、产检这些，办完当场问一句。 */
export const SEEN = /复查|复诊|体检|产检|化验|检查|验光/;
/** 钓鱼的：在哪钓的、钓了几斤，下回去之前用得上。 */
export const isFish = (x: { event?: string }) => x.event === 'diaoyu';
/** 这回之前写过的最近一句（10i-3：下回复查对着看）。 */
export const lastNote = (x: Run, today: string): { x: DoneItem; t: string } | undefined => {
  if (!SEEN.test(x.name) && !isFish(x)) return undefined;
  const notes = readNotes(), y = doneDates(today).find((v) => v.date < x.date && sameRun(v, x) && !!notes[v.key] && !fieldHelp(notes[v.key]) /* 像求助的不进单子、提醒 */);
  return y && { x: y, t: notes[y.key] };
};
