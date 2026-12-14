import { DAYS, F } from '../lib-F5';
import { b050Of } from '../app-F5/server/b050';
const c: Record<string, number> = {};
for (const d of DAYS) { const f = F(d); if (f.jieqi !== '冬至' && f.jieqi !== '夏至') continue;
  for (const ev of ['chuanjing', 'dongtu', 'pingji', 'gaiwu', 'shangliang']) { const r = b050Of(ev as any, f); for (const x of [...r.veto.map((v) => 'V ' + v), ...r.down.map((v) => 'D ' + v), ...r.notes.map((v) => 'N ' + v)]) if (/至/.test(x)) { const k = `${ev} ${f.jieqi} ${x.slice(0, 40)}`; c[k] = (c[k] ?? 0) + 1; } } }
console.log(c);
