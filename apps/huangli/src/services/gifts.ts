/** 人情账（D-0045，N32）：谁送了多少、我回了多少。纯记事，不讲吉凶；只存这台设备，不发给服务器。 */
import { useEffect, useState } from 'react';

export const GIFT_KEY = 'huangli.gifts.v1';
const EVT = 'huangli:gifts';
/** in：收的；没有就是送出去的。n：多少（元），礼物不写钱数的没有这一项。 */
export interface Gift { who: string; in?: true; n?: number; what: string; date: string }
export const isGift = (x: unknown): x is Gift => { const v = x as Gift | null; return !!v && typeof v === 'object' && typeof v.who === 'string' && !!v.who && v.who.length <= 12 && typeof v.what === 'string' && v.what.length <= 20 && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && (v.n === undefined || (typeof v.n === 'number' && v.n > 0 && v.n < 1e8)); };
export function readGifts(): Record<string, Gift> {
  try { const x: unknown = JSON.parse(localStorage.getItem(GIFT_KEY) ?? '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => isGift(v))) : {}; } catch { return {}; }
}
function save(x: Record<string, Gift>): boolean {
  try { localStorage.setItem(GIFT_KEY, JSON.stringify(x)); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
export const addGift = (g: Gift) => save({ ...readGifts(), [`${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`]: g });
export const dropGift = (id: string) => save(Object.fromEntries(Object.entries(readGifts()).filter(([k]) => k !== id)));
/** 一人一行：最近的在前。got、gave 是钱数合计；owe：收过、后来一直没回的。 */
export function byWho(gs: Record<string, Gift>): { who: string; got: number; gave: number; owe: boolean; list: [string, Gift][] }[] {
  const m = new Map<string, [string, Gift][]>();
  for (const e of Object.entries(gs).sort((a, b) => b[1].date.localeCompare(a[1].date))) m.set(e[1].who, [...(m.get(e[1].who) ?? []), e]);
  const sum = (xs: [string, Gift][], got: boolean) => xs.reduce((n, [, g]) => n + (!!g.in === got ? g.n ?? 0 : 0), 0);
  return [...m].map(([who, list]) => ({ who, got: sum(list, true), gave: sum(list, false), owe: !!list.find(([, g]) => g.in) && !list.some(([, g]) => !g.in && g.date >= list.find(([, v]) => v.in)![1].date), list }));
}
export function useGifts() {
  const [x, set] = useState(readGifts);
  useEffect(() => { const on = () => set(readGifts()); window.addEventListener(EVT, on); window.addEventListener('storage', on); return () => { window.removeEventListener(EVT, on); window.removeEventListener('storage', on); }; }, []);
  return x;
}
