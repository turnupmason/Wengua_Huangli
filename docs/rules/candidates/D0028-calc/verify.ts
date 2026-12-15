import { IDS, DAYS, tierWith, baseTier } from './lib';
const t0 = Date.now(); let n = 0, bad = 0;
const evs = process.argv[2] ? process.argv[2].split(',') : IDS;
for (const ev of evs as any) for (const d of DAYS.filter((d) => d.startsWith(process.argv[3] ?? '2027-0'))) { n++; if (tierWith(null, ev, d) !== baseTier(ev, d)) { bad++; if (bad < 5) console.log('MISMATCH', ev, d, tierWith(null, ev, d), baseTier(ev, d)); } }
console.log({ n, bad, ms: Date.now() - t0, per: (Date.now() - t0) / n });
