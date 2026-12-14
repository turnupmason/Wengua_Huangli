/**
 * 月相与日月食（规则集 1.30.0，创始人 2026-12-14 D-0026 第 3、4 条；规则记录 docs/rules/R-YXJ-1T0-003.md、004）。
 * 月相：用 App 农历同一套寿星算法（lunar-javascript 的 ShouXingUtil.msaLonT：日月黄经差为 90°、180°、270° 的时刻，减 ΔT 换世界时），
 * 按办事地时区（没给按北京）落到那一天。日月食：./data/eclipses.json（astronomy-engine 预算，1901–2099；vis 为能看见的办事地时区）。
 * 只在服务器上用。
 */
import { ShouXingUtil, Solar } from 'lunar-javascript';
import ECL from './data/eclipses.json';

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
  for (let k = k0 - 1; k <= k0 + 1 && !out; k++) for (const q of [1, 2, 3] as const) if (localDay(phaseMs(k, q), zone) === date) out = q;
  if (PHASE.size > 50000) PHASE.clear();
  PHASE.set(key, out);
  return out;
}

type Ecl = { k: string; peak: string; vis: string[] };
const LIST = (ECL as unknown as { cities: string[]; list: Ecl[] }).list;
export const ECL_CITIES = (ECL as unknown as { cities: string[] }).cities;
const BY_ZONE = new Map<string, Map<string, Ecl[]>>();
/**
 * 这天（按办事地 zone 的日期）有没有日食、月食：seen＝办事地能看见；zone 不在数据的 16 个办事地里时 seen 为 null（只提醒）。
 * 日期按食甚（peak）时刻在办事地的日期。
 */
export function eclipseOn(date: string, zone = BEIJING): { k: string; seen: boolean | null; vis: string[] }[] {
  let idx = BY_ZONE.get(zone);
  if (!idx) {
    idx = new Map();
    for (const e of LIST) {
      const d = localDay(Date.parse(e.peak.replace(/Z$/, ':00Z')), zone);
      idx.set(d, [...(idx.get(d) ?? []), e]);
    }
    BY_ZONE.set(zone, idx);
  }
  const known = ECL_CITIES.includes(zone);
  return (idx.get(date) ?? []).map((e) => ({ k: e.k, seen: known ? e.vis.includes(zone) : null, vis: e.vis }));
}
