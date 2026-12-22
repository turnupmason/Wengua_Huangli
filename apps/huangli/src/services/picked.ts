/** 定好的日子（「就定这天」）：每件事一天，只存在这台设备；今日页照着倒数。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, showLabel, type EventId } from '../domain/almanacShared';
import { isSang } from '../domain/plain';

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

/**
 * 别处定下的日子（第十轮复测 y3-N9、z9-N9、p17-N1、p18-N2、p19-13）：日课单定稿的几天、做七排期。
 * 一张单子一组（group），再存一次整组换掉，空的就是删掉；sang：丧事，今日页、提醒用语素净；hash：点了去哪一页。
 */
export interface KeptDate { name: string; date: string; sang?: boolean; hash?: string }
const KEPT = 'huangli.kept.v1';
export function readKept(): Record<string, KeptDate[]> {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEPT) ?? '{}');
    if (!x || typeof x !== 'object') return {};
    return Object.fromEntries(Object.entries(x).map(([g, v]) => [g, (Array.isArray(v) ? v : []).filter((k) => typeof k?.name === 'string' && k.name && /^\d{4}-\d{2}-\d{2}$/.test(String(k.date)))]));
  } catch { return {}; }
}
/** 存不了（无痕、满了）返回 false。 */
export function keepDates(group: string, list: KeptDate[]): boolean {
  const { [group]: _old, ...rest } = readKept();
  try {
    localStorage.setItem(KEPT, JSON.stringify(list.length ? { ...rest, [group]: list } : rest));
  } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 今天和往后定下的每一天（「就定这天」、加到日历、日课单、做七），近的在前；同名同一天只列一次。今日页倒数、提醒页、小组件同一份。 */
export interface Coming { key: string; name: string; date: string; sang: boolean; hash: string; event?: EventId; drop: () => void }
export function comingDates(today: string): Coming[] {
  const own: Coming[] = upcoming(readPicked(), today).map(([e, date]) => {
    const label = EVENT_LIST.find((v) => v.id === e)!.label;
    return { key: `${e}|${date}`, name: showLabel(label), date, sang: isSang(label), hash: `#/pick?e=${e}&m=${date.slice(0, 7)}&d=${date}`, event: e, drop: () => void setPicked(e, null) };
  });
  const kept: Coming[] = Object.entries(readKept()).flatMap(([g, xs]) => xs.filter((k) => k.date >= today).map((k) => ({
    key: `${g}|${k.name}|${k.date}`, name: k.name, date: k.date, sang: !!k.sang, hash: /^#\//.test(k.hash ?? '') ? k.hash! : `#/today?d=${k.date}`,
    drop: () => void keepDates(g, (readKept()[g] ?? []).filter((x) => x.name !== k.name || x.date !== k.date)),
  })));
  const all = [...own, ...kept].sort((a, b) => a.date.localeCompare(b.date));
  const same = (x: Coming) => all.filter((y) => y.name === x.name && y.date === x.date);
  // 同一天同一件事两处都定了：只列一次，删的时候两处一起删
  return all.filter((x) => same(x)[0] === x).map((x) => ({ ...x, drop: () => same(x).forEach((y) => y.drop()) }));
}
export function useComing(today: string): Coming[] {
  const [, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((n) => n + 1);
    window.addEventListener(EVT, on);
    window.addEventListener('storage', on);
    return () => (window.removeEventListener(EVT, on), window.removeEventListener('storage', on));
  }, []);
  return comingDates(today);
}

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
