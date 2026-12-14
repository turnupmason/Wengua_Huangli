import { DAYS, F } from '../lib-F3';
import { b050Of } from '../app-F3/server/b050';
for (const ev of ['xiuzao', 'shuzhu'] as any[]) {
  const c: Record<string, number> = {};
  for (const d of DAYS) { const r = b050Of(ev, F(d)); for (const x of [...r.veto.map((s: string) => 'V ' + s), ...r.down.map((s: string) => 'D ' + s)]) { const k = x.match(/火星|天贼|地贼|四离|四绝|伏断/)?.[0]; if (k) c[x.slice(0, 2) + k] = (c[x.slice(0, 2) + k] ?? 0) + 1; } }
  console.log(ev, JSON.stringify(c));
}
