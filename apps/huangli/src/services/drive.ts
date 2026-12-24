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
export interface Drive { on?: boolean; /** 不是常跑车的，也要每天那句带上跑长途避开几点（N18-N、r03g-1） */ far?: true; wd?: string; t?: string; go?: Record<string, string>; /** 每周那几天从哪天数起：换了周几、停了又开，都从那天重数（N12-J） */ from?: string; /** 那以前已经跑了几趟 */ ran?: number; /** 那以前最后一趟是哪天 */ last?: string }
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export function cleanDrive(x: unknown): Drive | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const day = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const v = x as Drive, go = v.go && typeof v.go === 'object' ? Object.entries(v.go).filter(([d, t]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof t === 'string' && TIME.test(t)).slice(-60) : [];
  return { ...(typeof v.on === 'boolean' ? { on: v.on } : {}), ...(v.far === true ? { far: true as const } : {}), ...(typeof v.wd === 'string' && /^1?2?3?4?5?6?7?$/.test(v.wd) && v.wd ? { wd: v.wd } : {}), ...(typeof v.t === 'string' && TIME.test(v.t) ? { t: v.t } : {}), ...(go.length ? { go: Object.fromEntries(go) } : {}), ...(day(v.from) ? { from: v.from } : {}), ...(Number.isInteger(v.ran) && v.ran! > 0 ? { ran: v.ran } : {}), ...(day(v.last) ? { last: v.last } : {}) };
}
export function readDrive(): Drive { try { return cleanDrive(JSON.parse(localStorage.getItem(DRIVE_KEY) ?? 'null')) ?? {}; } catch { return {}; } }
export function putDrive(p: Partial<Drive>): boolean {
  const old = readDrive(), x = { ...old, ...p };
  // 换了每周哪几天、停了、又开了：以前跑的先数进去，从今天重数（N12-J）
  if (('wd' in p && (p.wd || undefined) !== old.wd) || ('on' in p && p.on !== old.on)) { const r = driveRuns(nowClock().day, old); Object.assign(x, { ran: r.n, last: r.last, from: nowClock().day }); }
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
/** 天天都说跑长途的：开了「带上跑长途避开几点」，或者常跑车、不固定周几的。小组件那行钟点跟着换（r03 要什么）。 */
export const everyDrive = (x: Drive = readDrive()): boolean => (x.on ? !x.wd : !!x.far);
/** 每周都跑的那几天。 */
export const driveDay = (d: string, x: Drive = readDrive()) => !!x.on && !!x.wd?.includes(String(new Date(`${d}T00:00:00Z`).getUTCDay() || 7));

const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/**
 * 每周那几天已经跑过的（今天以前，过了自己算办完）：一共几趟、最近哪天、从哪天数起；「办过的事」用（N12-J：跑了一个月只记着单独登记的两趟）。
 * 没有 from 的旧存档从登记过的头一趟数起；一趟都没登记过的，「办过的事」那张卡头一回画出来时从当天记起并存下（MineView DoneCard），页上写明从哪天记起。
 */
export const driveRuns = (today: string, x: Drive = readDrive()): { n: number; last?: string; from?: string } => {
  const from = x.from ?? trips().map((t) => t.date).sort()[0], now = nowClock(), end = now.day === today && now.h >= 17 ? shift(today, 1) : today; // 傍晚车早开回来了，今天这趟也算（同 homeSay.ts late）
  const days = x.on && x.wd && from && from < end ? Array.from({ length: Math.min(3660, Math.round((Date.parse(end) - Date.parse(from)) / 864e5)) }, (_, i) => shift(from, i)).filter((d) => driveDay(d, x)) : [];
  return { n: (x.ran ?? 0) + days.length, last: days.at(-1) ?? x.last, ...(from ? { from } : {}) };
};
/** 往后 n 天里要出车的：每周那几天，加自己定的。 */
export const driveDays = (today: string, n = 16): string[] => {
  const x = readDrive(), end = shift(today, n);
  if (!x.on) return [];
  return [...new Set([...Array.from({ length: n }, (_, i) => shift(today, i)).filter((d) => driveDay(d, x)), ...trips().filter((t) => t.date >= today && t.date < end).map((t) => t.date)])].sort();
};
/** 往后 n 天出远门怎样，等级和选日子同一处；days 那几天才说一句。断网给空的，照样说避开几点。 */
export async function driveSays(today: string, days: string[], n = 16): Promise<Record<string, Trip>> {
  if (!days.length) return {};
  const s = loadStore(), a = pickDefaults('chuxing', s.sets[s.cur] ?? {}, nowClock().day);
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(shift(today, i * 8), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }]))).catch(() => []);
  const rows = parts.flatMap((p) => p.days), tier = new Map(rows.map((d) => [d.date, d.tiers[0]?.tier] as const));
  const x = readDrive(), car = !!x.on;
  // 这一周已经过了的那几趟
  const early = Array.from({ length: (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 }, (_, i) => shift(today, -1 - i)).filter((d) => (car && !x.wd) || driveDay(d, x) || trips().some((t) => t.date === d));
  const out = tripSays(days, (d) => tier.get(d), car, [...early, ...days]);
  return Object.fromEntries([...new Set([...days, ...tier.keys()])].map((d) => [d, { s: out[d] ?? '', ...(car && /凶/.test(tier.get(d) ?? '') ? { road: 'bad' as const } : {}) }]));
}
