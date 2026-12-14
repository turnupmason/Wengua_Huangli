import DZ from '../app/server/data/duizhao-720.json';
import { DAYS, F, tierWith, baseTier } from '../lib';
const ds = DAYS.filter((x) => F(x).monthNo === 12 && F(x).ganzhi === '乙巳');
for (const ev of ['anzang', 'libei', 'pochou', 'gaizang', 'shigu'] as any) console.log(ev, ds.map((d) => `${d}:${baseTier(ev, d)}`).join(' '));
(DZ as any).months['12']['乙巳'].xieji.yi = (DZ as any).months['12']['乙巳'].xieji.yi.filter((t: string) => !['破土', '安葬', '启攒'].includes(t));
for (const ev of ['anzang', 'libei', 'pochou', 'gaizang', 'shigu'] as any) console.log(ev, ds.map((d) => `${d}:${tierWith(null, ev, d)}`).join(' '));
