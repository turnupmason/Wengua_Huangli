# show.py 文件 表名 宮 起度 止度：列出某宮若干度的各量（印本格），并给加減差相邻差（核对用）
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b033lib import *
n, title, g, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
G = grid(table(n, title)); qs = sorted(set(q for (gg, q) in G if gg == g))
S = {x: v for x, v, *_ in series(G, '加減差')}
for d in range(a, b + 1):
    x = g * 30 + d
    cells = ['%s=%s' % (q, G[(g, q)].get(d, ('',))[0]) for q in qs]
    dd = (S.get(x + 1) - S.get(x)) if None not in (S.get(x), S.get(x + 1)) else None
    print(gname(x), ' '.join(cells), '｜差→下度', fmt(dd) if dd is not None else '?', '｜p%s' % (G[(g, '加減差')].get(d, ('', '', '?'))[2]))
