// Q21 杨公忌去六月初二（B018 C-B018-04）：baishi 钩子去掉六月（含闰六月）初二的杨公忌
import { diff, show, IDS, BRIDES } from '../lib';
const t = (f: any) => Math.abs(f.lunarMonth) === 6 && f.lunarDay === 2;
const h = { baishi: (f: any, out: any[]) => (t(f) ? out.filter((w) => w.name !== '杨公忌日') : out) };
show('Q21-A 全入口', diff(h, IDS, t));
show('Q21-A 婚嫁十二生肖', diff(h, ['jiaqu'], t, { couples: BRIDES }), '生肖×日');
