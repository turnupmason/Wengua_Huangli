/** 人情账（D-0045，N32）：谁送了多少、我回了多少。纯记事，不讲吉凶；只存这台设备，不发给服务器。 */
import { useEffect, useState } from 'react';
import { fieldHelp } from '../domain/helpGate';

export const GIFT_KEY = 'huangli.gifts.v1';
const EVT = 'huangli:gifts';
/** 名字格里写了求助的话：账照记，写成这个。 */
export const SOMEONE = '亲友';
/** in：收的；没有就是送出去的。n：多少（元），礼物不写钱数的没有这一项。 */
export interface Gift { who: string; in?: true; n?: number; what: string; date: string }
export const isGift = (x: unknown): x is Gift => { const v = x as Gift | null; return !!v && typeof v === 'object' && typeof v.who === 'string' && !!v.who && v.who.length <= 12 && typeof v.what === 'string' && v.what.length <= 20 && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && (v.n === undefined || (typeof v.n === 'number' && v.n > 0 && v.n < 1e8)); };
export function readGifts(): Record<string, Gift> {
  try { const x: unknown = JSON.parse(localStorage.getItem(GIFT_KEY) ?? '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => isGift(v)).map(([k, v]) => [k, fieldHelp(v.who) ? { ...v, who: SOMEONE } : v])) : {}; } catch { return {}; }
}
function save(x: Record<string, Gift>): boolean {
  try { localStorage.setItem(GIFT_KEY, JSON.stringify(x)); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** id：改原来那笔；不给就是新记一笔。 */
export const addGift = (g: Gift, id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`) => save({ ...readGifts(), [id]: g });
export const dropGift = (id: string) => save(Object.fromEntries(Object.entries(readGifts()).filter(([k]) => k !== id)));
/** 一人一行：最近的在前。got、gave 是钱数合计；owe：收过、后来一直没回的。 */
export function byWho(gs: Record<string, Gift>): { who: string; got: number; gave: number; owe: boolean; list: [string, Gift][] }[] {
  const m = new Map<string, [string, Gift][]>();
  for (const e of Object.entries(gs).sort((a, b) => b[1].date.localeCompare(a[1].date))) m.set(e[1].who, [...(m.get(e[1].who) ?? []), e]);
  const sum = (xs: [string, Gift][], got: boolean) => Math.round(xs.reduce((n, [, g]) => n + (!!g.in === got ? g.n ?? 0 : 0), 0) * 100) / 100; // 5.2 加 13.14 是 18.34，不写成 18.340000000000003
  return [...m].map(([who, list]) => ({ who, got: sum(list, true), gave: sum(list, false), owe: !!list.find(([, g]) => g.in) && !list.some(([, g]) => !g.in && g.date >= list.find(([, v]) => v.in)![1].date), list }));
}
/** 「88,888 元」。 */
export const yuan = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} 元`;
/** 一共收了、送了多少：钱加起来，送东西的报几份（a112：送过礼的没进总数）。 */
export const giftSum = (x: ReturnType<typeof byWho>[number]) => ([['收', true, x.got], ['送', false, x.gave]] as const).flatMap(([w, got, n]) => {
  const things = x.list.filter(([, g]) => !!g.in === got && !g.n).length, say = [n && yuan(n), things && `${n ? ' ' : ''}${things} 份礼`].filter(Boolean).join('和');
  return say ? [`${w} ${say}`] : [];
}).join('，');
/** 那天收的礼记过几位了。 */
export const giftsOn = (date: string): number => new Set(Object.values(readGifts()).filter((g) => g.in && g.date === date).map((g) => g.who)).size;
/** 去别人家的席、给他过生日：名字里带着送过礼、还没回的那位的，提一句「二姨上回给了 500 元（满月、周岁）」（N19 要什么）。 */
export function giftBack(name: string): string {
  const x = byWho(readGifts()).find((v) => v.owe && v.who.length > 1 && name.includes(v.who)), g = x?.list.find(([, v]) => v.in)?.[1];
  return x && g ? `${x.who}上回${g.n ? `给了 ${yuan(g.n)}` : '送了礼'}（${g.what}）` : '';
}
export function useGifts() {
  const [x, set] = useState(readGifts);
  useEffect(() => { const on = () => set(readGifts()); window.addEventListener(EVT, on); window.addEventListener('storage', on); return () => { window.removeEventListener(EVT, on); window.removeEventListener('storage', on); }; }, []);
  return x;
}
