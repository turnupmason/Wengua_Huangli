/**
 * 月相与日月食（规则集 1.30.0，创始人 2026-12-14 D-0026 第 3、4 条；规则记录 docs/rules/R-YXJ-1T0-003.md、004）。
 * 月相：用 App 农历同一套寿星算法（lunar-javascript 的 ShouXingUtil.msaLonT：日月黄经差为 90°、180°、270° 的时刻，减 ΔT 换世界时），
 * 按办事地时区（没给按北京）落到那一天。日月食：./data/eclipses.json（astronomy-engine 预算，1901–2099；vis 为能看见的办事地时区）。
 * 只在服务器上用。
 */
import ECL from './data/eclipses.json';

export { BEIJING, localDay, phaseMs, phaseOn } from '../src/domain/moon';
import { BEIJING, localDay, phaseOn } from '../src/domain/moon';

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

/**
 * 真灭没（书页 632）：朔（初一）逢角、盈（十五）逢牛、上弦与下弦（天文上下弦所在那天）逢虚、望（天文满月所在那天）逢亢、
 * 月尾（小月廿九、大月三十）逢鬼或娄；大月廿九逢鬼、娄不算。月相按办事地日期（server/astro.ts）。
 */
export function miemoOf(f: { xiu: string; lunarDay: number; lunarMonthDays: number; date: string }, zone = BEIJING): string | null {
  const x = f.xiu;
  if (f.lunarDay === 1 && x === '角') return '朔日逢角宿';
  if (f.lunarDay === 15 && x === '牛') return '盈日（十五）逢牛宿';
  if (f.lunarDay === f.lunarMonthDays && (x === '鬼' || x === '娄')) return `月尾（${f.lunarMonthDays === 30 ? '大月三十' : '小月廿九'}）逢${x}宿`;
  if (x !== '虚' && x !== '亢') return null;
  const p = phaseOn(f.date, zone);
  if (x === '虚' && (p === 1 || p === 3)) return `${p === 1 ? '上弦' : '下弦'}逢虚宿`;
  if (x === '亢' && p === 2) return '望日（满月）逢亢宿';
  return null;
}
