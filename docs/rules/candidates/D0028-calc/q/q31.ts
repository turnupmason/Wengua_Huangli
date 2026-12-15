// Q31 诹吉一票用 B066-cunyi 校正后的宜事（B066-B10）：正月辛未「纳财」当作纳畜（收账纳财不再记诹吉宜）、四月丁亥「沐浴」当作祭祀（洗头沐浴不再记诹吉宜）。
// 其余 cunyi 改正格在现行票里不单独起作用（r14 B066 impact.py 逐格核）。
import { diff, show } from '../lib';
const FIX: [number, string, string][] = [[1, '辛未', 'shoucai'], [4, '丁亥', 'muyu']];
const t = (f: any, ev: any) => FIX.some(([m, gz, e]) => m === f.monthNo && gz === f.ganzhi && e === ev);
const h = { dz: (ev: any, f: any, dz: any) => (t(f, ev) ? { ...dz, books: dz.books.map((b: any) => (b.id === 'zhuji' && b.verdict === '宜' ? { ...b, verdict: '未提', hits: [] } : b)) } : dz) };
show('Q31-A', diff(h, ['shoucai', 'muyu'], t));
