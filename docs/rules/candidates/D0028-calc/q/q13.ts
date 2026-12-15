// Q13 太岁冲本命、月建冲本命（B089-R212）：命重类（不含婚嫁，婚嫁要新娘生年干支另算）填「我家」生年，60 甲子合计。
// A：太岁（年支）冲本命降一等；B：太岁冲或月建冲本命降一等（同日两样只降一等）。月建＝节气月建（monthZhi）。
import { diffT, showT, down, IDS, JIAZI, chong } from './f3';
import { classOf } from '../app-F3/server/xiangzhu';
const evs = (process.argv[2] ? process.argv[2].split(',') : IDS.filter((e) => classOf(e) === '命重')) as any[];
const zhus = JIAZI.map((gz) => ({ gz }));
const ty = (f: any, z: any) => chong(f.yearZhi, z.gz[1]);
const yj = (f: any, z: any) => chong(f.monthZhi, z.gz[1]);
const mode = process.argv[3] ?? 'A';
if (mode === 'A') showT('Q13-A ' + evs.join(','), diffT({ post: (x: any) => down(x.tier) }, null, evs, (f, _e, z) => ty(f, z), { zhus }), '生年×日');
else showT('Q13-B ' + evs.join(','), diffT({ post: (x: any) => down(x.tier) }, null, evs, (f, _e, z) => ty(f, z) || yj(f, z), { zhus }), '生年×日');
