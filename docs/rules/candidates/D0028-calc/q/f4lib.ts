// F4 公用：内存改 EVENTS 规则（算完复原）、专项变动计数、剋择覆盖检查。
import { readFileSync } from 'node:fs';
import { diff, show, fmt, DAYS, F, EVENTS, type Hooks, type DayFacts, type EventId, type Res } from '../lib';
import { judge } from '../app/server/yuxiaji';
import { b050Of } from '../app/server/b050';
import { ruleOf } from '../app/src/domain/almanacShared';
export const rule = (id: string) => EVENTS.find((e) => e.id === id)! as any;
/** 改规则后跑 body，再复原（只复原顶层字段；list／byMonth 要整体换成新 Set，不在原 Set 上改）。 */
export function patched<T>(ps: [string, (r: any) => void][], body: () => T): T {
  const saves = ps.map(([id]) => { const r = rule(id); return [r, { ...r }] as const; });
  for (const [id, set] of ps) set(rule(id));
  try { return body(); } finally { for (const [r, s] of saves) { for (const k of Object.keys(r)) delete r[k]; Object.assign(r, s); } }
}
export const addJi = (hit: (f: DayFacts) => boolean, why: string) => (r: any) => { const o = r.extraJi; r.extraJi = (f: DayFacts) => [...[o?.(f)].flat().filter((x: any) => !!x), ...(hit(f) ? [why] : [])]; };
export const listAdd = (add: string[], del: string[] = []) => (r: any) => { r.list = new Set([...r.list].filter((x: string) => !del.includes(x)).concat(add)); };
/** 专项（玉匣记 judge）等级变动天数。 */
export function zx(evs: EventId[], trig: (f: DayFacts, ev: EventId) => boolean, ps: [string, (r: any) => void][], h: Hooks = {}) {
  let n = 0;
  for (const ev of [...new Set(evs.map(ruleOf))].filter((e) => e !== 'jiaqu')) for (const d of DAYS) { const f = F(d); if (!trig(f, ev)) continue;
    const a = judge(ev, d, undefined, f).level;
    (globalThis as any).__D28 = h; const b = patched(ps, () => judge(ev, d, undefined, f).level); (globalThis as any).__D28 = null;
    if (a !== b) n++; }
  return n;
}
/** 一个选项：改规则 ps＋钩子 h，触发日重算综合；同时数专项。 */
export function opt(tag: string, evs: EventId[], trig: (f: DayFacts, ev: EventId) => boolean, ps: [string, (r: any) => void][] = [], h: Hooks = {}): Res {
  const r = patched(ps, () => diff(h, evs, trig));
  const z = ps.length || h.judge ? zx(evs, trig, ps, h) : 0;
  console.log(`${tag}\t${fmt(r)}；专项 ${z} 天\t${JSON.stringify(r.byEv)}\t${JSON.stringify(r.dir)}\t${r.ex.join('；')}`);
  return r;
}
/** 剋择覆盖：触发日里 b050Of 已含 re 的（不能用／降一等／提醒）天数。 */
export function cover(tag: string, ev: EventId, trig: (f: DayFacts) => boolean, re: RegExp) {
  let t = 0, v = 0, dn = 0, nt = 0; const ex = new Set<string>();
  for (const d of DAYS) { const f = F(d); if (!trig(f)) continue; t++; const b = b050Of(ev, f);
    const hv = b.veto.filter((x) => re.test(x)), hd = b.down.filter((x) => re.test(x)), hn = [...b.notes, ...b.tips].filter((x) => re.test(x));
    if (hv.length) v++; else if (hd.length) dn++; else if (hn.length) nt++; [...hv, ...hd, ...hn].forEach((x) => ex.size < 3 && ex.add(x.slice(0, 50))); }
  console.log(`覆盖·${tag}\t触发 ${t} 天：剋择不能用 ${v}、降一等 ${dn}、只提醒 ${nt}\t${[...ex].join('｜')}`);
}
export const R14DATA = '/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/';
export const J = (f: string) => JSON.parse(readFileSync(R14DATA + f, 'utf8'));
export { diff, show, fmt };
