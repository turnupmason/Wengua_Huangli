/**
 * 常跑车（N12-3）：办过、定过两趟出远门的问一次；答「是」的，再加一天记成「出车」，过了自己算办完；能选每周几都跑。几点走（N12-6）也记在这里。只存本机。
 */
import { useEffect, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { tripSays, type Trip } from '../domain/drive';
import { fetchOften } from './api';
import { loadStore } from './jia';
import { pickDefaults } from './pickArgs';
import { comingDates, type Coming } from './picked';

export const DRIVE_KEY = 'huangli.drive.v1';
export const DRIVE_EVT = 'huangli:drive';
/** on：是不是常跑车，没答过没有；wd：每周几跑（'1'＝周一……'7'＝周日）；go：哪天几点走；t：平常几点走（N12-C）。 */
export interface Drive { on?: boolean; /** 不是常跑车的，也要每天那句带上出远门好不好走（N18-N） */ far?: true; wd?: string; t?: string; go?: Record<string, string>; /** 排好了要说「不宜出远门」的几天：七天里只说一回，隔天重排也记得 */ bad?: string[] }
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export function cleanDrive(x: unknown): Drive | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const v = x as Drive, go = v.go && typeof v.go === 'object' ? Object.entries(v.go).filter(([d, t]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof t === 'string' && TIME.test(t)).slice(-60) : [];
  return { ...(typeof v.on === 'boolean' ? { on: v.on } : {}), ...(v.far === true ? { far: true as const } : {}), ...(typeof v.wd === 'string' && /^1?2?3?4?5?6?7?$/.test(v.wd) && v.wd ? { wd: v.wd } : {}), ...(typeof v.t === 'string' && TIME.test(v.t) ? { t: v.t } : {}), ...(go.length ? { go: Object.fromEntries(go) } : {}), ...(Array.isArray(v.bad) && v.bad.some((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) ? { bad: v.bad.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-8) } : {}) };
}
export function readDrive(): Drive { try { return cleanDrive(JSON.parse(localStorage.getItem(DRIVE_KEY) ?? 'null')) ?? {}; } catch { return {}; } }
export function putDrive(p: Partial<Drive>): boolean {
  const x = { ...readDrive(), ...p };
  // 填过哪天几点走的，又说常跑车：平常也照那个钟点，不用再填一遍
  if (x.on && !x.t && (p.on || p.go)) x.t = Object.entries(x.go ?? {}).sort().at(-1)?.[1];
  try { localStorage.setItem(DRIVE_KEY, JSON.stringify(cleanDrive(x) ?? {})); } catch { return false; }
  window.dispatchEvent(new Event(DRIVE_EVT));
  return true;
}
export function useDrive(): Drive {
  const [x, set] = useState(readDrive);
  useEffect(() => { const on = () => set(readDrive()); window.addEventListener(DRIVE_EVT, on); return () => window.removeEventListener(DRIVE_EVT, on); }, []);
  return x;
}
/** 出过、定了几趟（回程不算）。 */
export const trips = (): Coming[] => comingDates('').filter((x) => x.event === 'chuxing' && x.name !== '返程');
/** 问不问「常跑车？」：两趟以上、还没答过。 */
export const askDrive = () => readDrive().on === undefined && trips().length > 1;
/** 那天几点走：单独填过的先算，常跑车的没填就照平常几点走。提醒、定日卡、首页都问它。 */
export const goAt = (d: string, x: Drive = readDrive()): string | undefined => x.go?.[d] ?? (x.on ? x.t : undefined);
/** 每周都跑的那几天。 */
export const driveDay = (d: string, x: Drive = readDrive()) => !!x.on && !!x.wd?.includes(String(new Date(`${d}T00:00:00Z`).getUTCDay() || 7));

const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 往后 n 天里要出车的：每周那几天，加自己定的。 */
export const driveDays = (today: string, n = 16): string[] => {
  const x = readDrive(), end = shift(today, n);
  if (!x.on) return [];
  return [...new Set([...Array.from({ length: n }, (_, i) => shift(today, i)).filter((d) => driveDay(d, x)), ...trips().filter((t) => t.date >= today && t.date < end).map((t) => t.date)])].sort();
};
/** 往后 n 天出远门怎样，等级和选日子同一处；days 那几天才说一句。断网给空的，照样说避开几点。昨天刚出远门的，今天不说「不宜出远门」（N18-E）。 */
export async function driveSays(today: string, days: string[], n = 16): Promise<Record<string, Trip>> {
  if (!days.length) return {};
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day);
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(shift(today, i * 8), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }]))).catch(() => []);
  const rows = parts.flatMap((p) => p.days), tier = new Map(rows.map((d) => [d.date, d.tiers[0]?.tier] as const));
  const ahead = (d: string) => { const xs = rows.filter((x) => x.date > d && !x.tiers[0]?.none), x = xs.find((v) => /吉/.test(v.tiers[0]?.tier ?? '')) ?? xs.find((v) => v.tiers[0]?.tier === '平'); return x?.date; };
  const soon = (d: string) => { const n = ahead(d), x = rows.find((v) => v.date > d && v.date <= shift(d, 2) && v.tiers[0]?.tier === '平'); return x && n && n > shift(d, 2) ? x.date : undefined; };
  const car = !!readDrive().on, went = new Set(car ? [] : trips().map((t) => shift(t.date, 1)));
  const past = (readDrive().bad ?? []).filter((d) => d < today), out = tripSays(days.filter((d) => !went.has(d)), (d) => tier.get(d), past.at(-1), car, !!readDrive().far);
  const bad = [...past, ...Object.keys(out).filter((d) => out[d].includes('不宜出远门')).sort()].slice(-8);
  try { if (tier.size) localStorage.setItem(DRIVE_KEY, JSON.stringify(cleanDrive({ ...readDrive(), bad }))); } catch { /* 记不下就可能多说一回 */ }
  return Object.fromEntries([...new Set([...days, ...tier.keys()])].map((d) => [d, { s: out[d] ?? '', ...(went.has(d) ? { road: 'back' as const } : /凶/.test(tier.get(d) ?? '') ? { road: car ? 'bad' as const : 'no' as const } : {}), ...(out[d]?.includes('不宜出远门') ? { next: ahead(d), ...(soon(d) ? { soon: soon(d) } : {}) } : {}) }]));
}
