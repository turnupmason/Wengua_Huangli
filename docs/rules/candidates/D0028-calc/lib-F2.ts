// D0028 试算公用：按 wh-r1300（规则集 1.31.0）副本 app/ 逐日算综合等级，钩子见 app/server 里标「D0028 试算钩子」的三处。
// 口径：2025-01-01～2028-12-31；家庭不填「我家」；婚嫁按只填女方生肖、十二生肖各算一遍；涉坐山的按 24 山各算一遍。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tierOnly } from './app-F2/server/almanac';
import { dayFacts, EVENTS, type DayFacts } from './app-F2/server/yuxiaji';
import { EVENT_LIST, TIERS, type EventId, type ZongTier, type Couple, type Zhu } from './app-F2/src/domain/almanacShared';
export { dayFacts, EVENTS, TIERS, EVENT_LIST };
export type { DayFacts, EventId, ZongTier, Couple, Zhu };
export const ROOT = '/private/tmp/claude-501/s/346655218260/scratchpad/D0028-calc';
export const DAYS: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) DAYS.push(new Date(t).toISOString().slice(0, 10));
const FC = new Map<string, DayFacts>();
export const F = (d: string) => { let f = FC.get(d); if (!f) FC.set(d, (f = dayFacts(d))); return f; };
export const IDS = EVENT_LIST.map((e) => e.id).filter((id) => id !== 'jiaqu') as EventId[];
export const LABEL = Object.fromEntries(EVENT_LIST.map((e) => [e.id, e.label])) as Record<string, string>;
const Z = 'ABPXZ';
const BL = JSON.parse(readFileSync('/Users/masonliu/Documents/wh-r1300/apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.31.0.json', 'utf8'));
export const baseTier = (ev: EventId, d: string): ZongTier => TIERS[Z.indexOf(BL.zonghe[ev][d.slice(0, 7)][Number(d.slice(8)) - 1])];
export const ZHI = [...'子丑寅卯辰巳午未申酉戌亥'];
export const SHAN = ['壬', '子', '癸', '丑', '艮', '寅', '甲', '卯', '乙', '辰', '巽', '巳', '丙', '午', '丁', '未', '坤', '申', '庚', '酉', '辛', '戌', '乾', '亥'];
export const good = (t: ZongTier) => TIERS.indexOf(t) <= 2; // 上吉、次吉、平＝可用
export const down = (t: ZongTier): ZongTier => (TIERS.indexOf(t) <= 2 ? TIERS[TIERS.indexOf(t) + 1] : t);
export const veto = (t: ZongTier): ZongTier => TIERS[Math.max(TIERS.indexOf(t), 3)];
export const up = (t: ZongTier): ZongTier => (TIERS.indexOf(t) > 0 && TIERS.indexOf(t) <= 3 ? TIERS[TIERS.indexOf(t) - 1] : t);
export type Hooks = { baishi?: (f: DayFacts, out: any[]) => any[]; judge?: (id: EventId, f: DayFacts, r: any, c?: Couple) => any; dz?: (ev: EventId, f: DayFacts, dz: any, ui: EventId) => any; post?: (x: { event: EventId; ui: EventId; f: DayFacts; tier: ZongTier; base: ZongTier; yes: string[]; no: string[]; zhu?: Zhu; couple?: Couple; level: string; b5: any; xz: any }) => ZongTier | undefined };
export const tierWith = (h: Hooks | null, ev: EventId, d: string, c?: Couple, zhu?: Zhu): ZongTier => {
  (globalThis as any).__D28 = h; try { return tierOnly(ev, d, c, zhu); } finally { (globalThis as any).__D28 = null; }
};
/** 缓存的基准等级（带生肖、带坐山的基线文件没有，现算一次存 out/）。key：ev|c|shan */
const CACHE = new Map<string, string>();
export function baseOf(ev: EventId, d: string, c?: Couple, zhu?: Zhu): ZongTier {
  if (!c && !zhu) return baseTier(ev, d);
  const k = `${ev}|${c ? (c.bride ?? '') + (c.groom ?? '') : ''}|${zhu ? JSON.stringify(zhu) : ''}`;
  let s = CACHE.get(k);
  if (!s) {
    const fn = `${ROOT}/out/base-${Buffer.from(k).toString('hex')}.txt`;
    if (existsSync(fn)) s = readFileSync(fn, 'utf8');
    else { s = DAYS.map((x) => Z[TIERS.indexOf(tierWith(null, ev, x, c, zhu))]).join(''); writeFileSync(fn, s); }
    CACHE.set(k, s);
  }
  return TIERS[Z.indexOf(s[DAYS.indexOf(d)])];
}
export type Res = { n: number; up: number; dn: number; out: number; into: number; byEv: Record<string, number>; dir: Record<string, number>; ex: string[] };
/** 逐日比较：trigger 为真的（事，日）才重算（其余与基准同）。 */
export function diff(h: Hooks, evs: EventId[], trigger: (f: DayFacts, ev: EventId) => boolean = () => true, opt: { couples?: Couple[]; zhus?: Zhu[] } = {}): Res {
  const r: Res = { n: 0, up: 0, dn: 0, out: 0, into: 0, byEv: {}, dir: {}, ex: [] };
  const cs = opt.couples ?? [undefined];
  const zs = opt.zhus ?? [undefined];
  for (const ev of evs) for (const c of cs) for (const z of zs) for (const d of DAYS) {
    const f = F(d);
    if (!trigger(f, ev)) continue;
    const a = baseOf(ev, d, c, z), b = tierWith(h, ev, d, c, z);
    if (a === b) continue;
    r.n++; const w = TIERS.indexOf(b) > TIERS.indexOf(a); w ? r.dn++ : r.up++;
    if (good(a) && !good(b)) r.out++; if (!good(a) && good(b)) r.into++;
    r.byEv[LABEL[ev] ?? ev] = (r.byEv[LABEL[ev] ?? ev] ?? 0) + 1; r.dir[`${a}→${b}`] = (r.dir[`${a}→${b}`] ?? 0) + 1;
    if (r.ex.length < 4) r.ex.push(`${LABEL[ev]}${c ? `(女${c.bride})` : ''}${z?.shan ? `(${z.shan}山)` : ''} ${d} ${a}→${b}`);
  }
  return r;
}
export const fmt = (r: Res, unit = '事×日') => `综合 ${r.n} ${unit}（升 ${r.up}、降 ${r.dn}；其中跌出可用 ${r.out}${r.into ? `、进入可用 ${r.into}` : ''}）`;
export const BRIDES: Couple[] = ZHI.map((z) => ({ bride: z }));
export const SHANS: Zhu[] = SHAN.map((s) => ({ shan: s }) as Zhu);
export const show = (tag: string, r: Res, unit?: string) => console.log(`${tag}\t${fmt(r, unit)}\t${JSON.stringify(r.byEv)}\t${JSON.stringify(r.dir)}\t${r.ex.join('；')}`);
