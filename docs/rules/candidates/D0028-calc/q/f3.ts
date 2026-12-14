// F3 公用：只算触发的（事，日[,人]）——基准与改后都现算（基准不加钩子、不开 __F3 开关）。用私有副本 app-F3（开关见其中 __F3）。
import { DAYS, F, TIERS, LABEL, tierWith, good, type Hooks, type EventId, type Couple, type Zhu, type DayFacts, type ZongTier } from '../lib-F3';
export * from '../lib-F3';
export type R = { n: number; up: number; dn: number; out: number; into: number; trig: number; byEv: Record<string, number>; dir: Record<string, number>; ex: string[] };
export function diffT(h: Hooks | null, sw: any, evs: EventId[], trig: (f: DayFacts, ev: EventId, z?: Zhu, c?: Couple) => boolean, opt: { zhus?: (Zhu | undefined)[]; couples?: (Couple | undefined)[] } = {}): R {
  const r: R = { n: 0, up: 0, dn: 0, out: 0, into: 0, trig: 0, byEv: {}, dir: {}, ex: [] };
  for (const ev of evs) for (const c of opt.couples ?? [undefined]) for (const z of opt.zhus ?? [undefined]) for (const d of DAYS) {
    const f = F(d);
    if (!trig(f, ev, z, c)) continue;
    r.trig++;
    const a: ZongTier = tierWith(null, ev, d, c, z);
    (globalThis as any).__F3 = sw;
    let b: ZongTier;
    try { b = tierWith(h, ev, d, c, z); } finally { (globalThis as any).__F3 = null; }
    if (a === b) continue;
    r.n++; TIERS.indexOf(b) > TIERS.indexOf(a) ? r.dn++ : r.up++;
    if (good(a) && !good(b)) r.out++; if (!good(a) && good(b)) r.into++;
    const k = LABEL[ev] ?? ev; r.byEv[k] = (r.byEv[k] ?? 0) + 1; r.dir[`${a}→${b}`] = (r.dir[`${a}→${b}`] ?? 0) + 1;
    if (r.ex.length < 3) r.ex.push(`${k}${c ? `(女${c.bride})` : ''}${z ? JSON.stringify(z) : ''} ${d} ${a}→${b}`);
  }
  return r;
}
export const fmtT = (r: R, unit = '事×日') => `综合 ${r.n} ${unit}（升 ${r.up}、降 ${r.dn}；其中跌出可用 ${r.out}${r.into ? `、进入可用 ${r.into}` : ''}）［触发 ${r.trig}］`;
export const showT = (tag: string, r: R, unit?: string) => console.log(`${tag}\t${fmtT(r, unit)}\t${JSON.stringify(r.byEv)}\t${JSON.stringify(r.dir)}\t${r.ex.join('；')}`);
export const GAN = '甲乙丙丁戊己庚辛壬癸', ZHIS = '子丑寅卯辰巳午未申酉戌亥';
export const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHIS[i % 12]);
export const chong = (a: string, b: string) => (ZHIS.indexOf(a) + 6) % 12 === ZHIS.indexOf(b);
