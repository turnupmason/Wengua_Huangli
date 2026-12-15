// Q29 协纪别名误配（B007 C-B007-22）
// 甲：在内存改 duizhao.ts ALIASES（各书共用这张表，鳌头、历学会通等也随之变）；乙：只换《协纪》《诹吉》那一票（候选原意）
import { diff, show } from '../lib';
import { ALIASES, duizhaoOf } from '../app/server/duizhao';
const NEW: any = { cangku: ['修仓库', '作仓', '造仓', '修仓'], diaoyu: ['取鱼', '捕鱼', '结网'] };
for (const ev of ['cangku', 'diaoyu'] as const) {
  const old = ALIASES[ev];
  ALIASES[ev] = NEW[ev]; show(`Q29 甲 各书共用别名 ${ev}`, diff({}, [ev])); ALIASES[ev] = old;
  const h = { dz: (e: any, f: any, dz: any) => { ALIASES[ev] = NEW[ev]; const n = duizhaoOf(f.date, e, f); ALIASES[ev] = old; return { ...dz, books: dz.books.map((b: any) => (b.id === 'xieji' || b.id === 'zhuji' ? n.books.find((x: any) => x.id === b.id) : b)) }; } };
  show(`Q29 乙 只换协纪诹吉票 ${ev}`, diff(h, [ev]));
}
