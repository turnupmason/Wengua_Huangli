// Q23 月忌不忌嫁娶（B014-04）：A 婚嫁、订婚综合不算月忌（baishi 钩子在这两件事的计算里去掉月忌日）
import { diff, show, BRIDES } from '../lib';
const t = (f: any) => [5, 14, 23].includes(f.lunarDay);
const h = { baishi: (_f: any, out: any[]) => out.filter((w) => w.name !== '月忌日') };
show('Q23-A 订婚定亲', diff(h, ['dinghun'], t));
show('Q23-A 婚嫁十二生肖', diff(h, ['jiaqu'], t, { couples: BRIDES }), '生肖×日');
