/**
 * 月相（2026-12-15 从 server/astro.ts 挪出，日历「望日」与推算也用）：寿星算法求上弦、望、下弦的时刻，按办事地时区落到那一天。
 * 口径见 server/astro.ts 文件头（规则集 1.30.0，D-0026 第 3 条；D-0028 Q49 望日按天文望）。
 */
import { ShouXingUtil, Solar } from 'lunar-javascript';
import { memo } from './memo';

export const BEIJING = 'Asia/Shanghai';
const FMT = new Map<string, Intl.DateTimeFormat>();
/** 某一瞬间（UTC 毫秒）在 zone 的公历日期（认不得的时区按北京）。 */
export function localDay(ms: number, zone = BEIJING): string {
  let f = FMT.get(zone);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: BEIJING, year: 'numeric', month: '2-digit', day: '2-digit' });
    }
    FMT.set(zone, f);
  }
  return f.format(ms);
}

/** 第 k 个朔望月（k＝0 为 2000-01-06 前后那次朔）的第 q 个月相（0 朔、1 上弦、2 望、3 下弦）的世界时（毫秒）。 */
export function phaseMs(k: number, q: number): number {
  const w = (k + q / 4) * 2 * Math.PI;
  let t = ShouXingUtil.msaLonT(w) * 36525; // 力学时，J2000 起的日数
  t -= ShouXingUtil.dtT(t);
  return (t + 2451545 - 2440587.5) * 864e5;
}

const atMs = memo((n: number) => phaseMs(Math.floor(n / 4), ((n % 4) + 4) % 4)); // 前后三个月相反复要，同一个只推算一次
const PHASE = new Map<string, 1 | 2 | 3 | null>();
/** 这天（办事地日期）是不是天文上弦（1）、望（2）、下弦（3）所在的那一天。 */
export function phaseOn(date: string, zone = BEIJING): 1 | 2 | 3 | null {
  const key = `${date}|${zone}`;
  const hit = PHASE.get(key);
  if (hit !== undefined) return hit;
  const [y, m, d] = date.split('-').map(Number);
  const jd = Solar.fromYmd(y, m, d).getJulianDay();
  const k0 = Math.floor((jd - 2451550.1) / 29.530588853);
  let out: 1 | 2 | 3 | null = null;
  for (let k = k0 - 1; k <= k0 + 1 && !out; k++) for (const q of [1, 2, 3] as const) if (localDay(atMs(k * 4 + q), zone) === date) out = q;
  if (PHASE.size > 50000) PHASE.clear();
  PHASE.set(key, out);
  return out;
}

