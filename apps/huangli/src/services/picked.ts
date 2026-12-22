/** 定好的日子（「就定这天」）：每件事一天，只存在这台设备；今日页照着倒数。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, type EventId } from '../domain/almanacShared';

const KEY = 'huangli.picked.v1';
const EVT = 'huangli:picked';
export type Picked = Partial<Record<EventId, string>>;

export function readPicked(): Picked {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!x || typeof x !== 'object') return {};
    return Object.fromEntries(Object.entries(x).filter(([e, d]) => EVENT_LIST.some((v) => v.id === e) && /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
  } catch { return {}; }
}
/** date 为 null：不定了。存不了（无痕、满了）返回 false。 */
export function setPicked(event: EventId, date: string | null): boolean {
  const { [event]: _old, ...rest } = readPicked();
  try {
    localStorage.setItem(KEY, JSON.stringify(date ? { ...rest, [event]: date } : rest));
  } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 上次在选日子看的那件事（第十轮 p39-1：回来接着看），今日页给一个入口；只存这台设备。 */
const LAST = 'huangli.last.v1';
export const setLastEvent = (e: EventId) => { try { localStorage.setItem(LAST, e); } catch { /* 存不了就不记 */ } };
export function lastEvent(): EventId | undefined {
  try { const e = localStorage.getItem(LAST); return EVENT_LIST.find((v) => v.id === e)?.id; } catch { return undefined; }
}
/** 今天和往后的，近的在前。 */
export const upcoming = (p: Picked, today: string) => (Object.entries(p) as [EventId, string][]).filter(([, d]) => d >= today).sort((a, b) => a[1].localeCompare(b[1]));
export const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

export function usePicked(): Picked {
  const [p, set] = useState(readPicked);
  useEffect(() => {
    const on = () => set(readPicked());
    window.addEventListener(EVT, on);
    window.addEventListener('storage', on);
    return () => (window.removeEventListener(EVT, on), window.removeEventListener('storage', on));
  }, []);
  return p;
}
