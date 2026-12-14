import { DAYS, F, baseTier } from '../lib-F6';
import { b050Of } from '../app-F6/server/b050';
const G = globalThis as any; const c: Record<string, number> = {};
for (const d of DAYS) { const f = F(d); G.__F6 = { q84: 1 }; const r = b050Of('banjia', f); G.__F6 = undefined; const r0 = b050Of('banjia', f);
  const add = [...r.veto, ...r.down].filter((x) => /往亡|归忌/.test(x)); if (!add.length) continue; const k = `${baseTier('banjia', d)} 现有veto${r0.veto.length} down${r0.down.length} 加:${add.join('/').slice(0, 20)}`; c[k] = (c[k] ?? 0) + 1; }
console.log(c);
