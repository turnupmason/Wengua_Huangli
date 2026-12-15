// Q52 改写后剩下的部分：修造起房（修方随之）补火星、天贼、地贼、四离四绝；竖柱只补天贼、地贼（竖柱火星、四离四绝 1.30.0 已照《剋择讲义》三级）。
import { diffT, showT } from './f3';
import ZZ from '/Users/masonliu/Documents/wh-b3/docs/sources/data/B089-p5311-5345-zaozang.json';
import QZ from '/Users/masonliu/Documents/wh-b3/docs/sources/data/B089-卷六-起造吉凶日.json';
const HX = (ZZ as any).火星.data as Record<string, string[]>;
const M = (QZ as any)['神煞月表（字串依正月→十二月）']['竖造日凶(¶5301–5309)'];
const hx = (f: any) => HX[Object.keys(HX).find((k) => k.includes(f.monthZhi))!].includes(f.ganzhi);
const tz = (f: any) => M.天贼[f.monthNo - 1] === f.zhi, dz = (f: any) => M.地贼[f.monthNo - 1] === f.zhi, lj = (f: any) => !!f.siLiJue;
const xz = (f: any) => hx(f) || tz(f) || dz(f) || lj(f), sz = (f: any) => tz(f) || dz(f);
const h = { judge: (id: string, f: any, r: any) => ((id === 'xiuzao' && xz(f)) || (id === 'shuzhu' && sz(f)) ? { ...r, level: '忌', ji: [...r.ji, 'B089 竖造忌'] } : undefined) };
showT('Q52-A 改写后', diffT(h, null, ['xiuzao', 'xiufang', 'shuzhu'] as any, (f) => xz(f)));
