/** 上次看的那件事，和「每月都记的」头一回是哪天。外壳（App.tsx）一打开就要，不带 picked.ts 那一大串。别处照旧从 ./picked 取。 */
import { nowClock, type EventId } from '../domain/almanacShared';

/** 上次在选日子看的那件事（第十轮 p39-1：回来接着看），今日页给一个入口；只存这台设备。 */
const LAST = 'huangli.last.v1';
/** 上次点的那件：d 哪天点的，n 每件「接着看」在首页出过哪几天。以前只存名字的，照样认。 */
export interface Last { e: string; d?: string; /** 最后翻到哪个月 */ m?: string; n?: Record<string, string[]>; /** 婚礼、搬家这类翻到过往后哪个月，各记各的（领证和婚礼分开）：m 哪个月，d 哪天看的 */ b?: Record<string, { m: string; d: string }> }
export const readLast = (): Last => { try { const s = localStorage.getItem(LAST) ?? ''; const x: unknown = s.startsWith('{') ? JSON.parse(s) : { e: s }; return x && typeof (x as Last).e === 'string' ? (x as Last) : { e: '' }; } catch { return { e: '' }; } };
export const writeLast = (x: Last) => { try { localStorage.setItem(LAST, JSON.stringify(x)); } catch { /* 存不了就不记 */ } };
/** month：看着哪个月。祈福的记下来：拜太岁要等立春，搜「拜太岁」带到二月的，首页别推立春前的（r24i-6）。 */
export const setLastEvent = (e: EventId, month?: string) => { const x = readLast(); writeLast({ ...x, e, d: nowClock().day, ...(e === 'qifu' && month ? { m: month } : x.e === e ? {} : { m: undefined }), ...(x.b?.[e] ? { b: { ...x.b, [e]: { ...x.b[e], d: nowClock().day } } } : {}) }); };
/** 每月都记的，today 以前最近那一回是哪天；头一回还没到的给空。 */
export function monthlyBefore(date: string, today: string): string {
  const back = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const a = monthly(date, back(today, -31)), b = monthly(date, back(a, 1)); // 两回最多隔 31 天
  return [b, a].find((x) => x < today) ?? '';
}
/** 每月都记的，today 起头一回是哪天；那个月没有这一号的取月底。 */
export function monthly(date: string, today: string): string {
  const [y, m, d] = date.split('-').map(Number);
  for (let i = 0; ; i++) {
    const x = new Date(Date.UTC(y, m - 1 + i, Math.min(d, new Date(Date.UTC(y, m + i, 0)).getUTCDate()))).toISOString().slice(0, 10);
    if (x >= today) return x;
  }
}
