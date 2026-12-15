import { DAYS, F, tierWith, baseTier } from '../lib-F5';
import { b050Of } from '../app-F5/server/b050';
const G = globalThis as any; let k = 0;
for (const d of DAYS) { const f = F(d); if (f.lunarDay !== 25) continue;
  const a = b050Of('banjia' as any, f); G.__F5ACT = (ev: string, it: any, act: string) => (ev === 'banjia' && /横天朱雀/.test(it.name) && act === 'veto' ? 'down' : undefined);
  const b = b050Of('banjia' as any, f); const t = tierWith({ post: (x) => { if (k < 8) console.log(d, x.base, x.tier, JSON.stringify(x.b5.veto), JSON.stringify(x.b5.down)); return undefined; } }, 'banjia' as any, d); G.__F5ACT = null;
  if (k++ < 8) console.log(d, baseTier('banjia' as any, d), t, JSON.stringify(a.veto), '|', JSON.stringify(b.veto), JSON.stringify(b.down)); }
