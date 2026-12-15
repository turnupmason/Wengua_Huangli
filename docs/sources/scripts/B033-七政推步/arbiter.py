# B033 加減立成疑格裁定（S6）：对 13 张「宮×度」加減立成的每一格，用三路证据——左链（上一度＋加減分）、
# 右链（下一度－本度加減分）、对称位（360°−x 同值）——投票，给出「印本不误／进位差／应作某值」。
# 用法：python -X utf8 -P -E arbiter.py [表名关键字]   输出 TSV：表｜格｜印本｜左链｜右链｜对称｜裁定
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b033lib import *

EQ = [('jiajian-ri-yue', '太陽加減立成', 1)] + [('jiajian-ri-yue', t, 60) for t in ('太陰經度第一加減比敷立成', '太陰經度第二加減遠近立成')] + \
     [('jiajian-wuxing', '%s星第%s' % (p, k), 60) for p in '土木火金水' for k in ('一加減比敷立成', '二加減遠近立成')]
key = sys.argv[1] if len(sys.argv) > 1 else ''
out = []


def F(v, unit):
    return fmt(v, '秒' if unit == 1 else '分') if v is not None else '—'


for n, title, unit in EQ:
    if key not in title:
        continue
    G = grid(table(n, title))
    S = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, '加減差')}
    D = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, '加減分')}
    third = [q for (g, q) in G if q not in ('加減差', '加減分')]
    T3 = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, third[0])} if third else {}
    val = lambda T, x: T[x % 360][0] if x % 360 in T else None
    fixed = {}
    for x in sorted(S):
        v = S[x][0]
        a, b = val(S, x - 1), val(S, x + 1)
        trend = (1 if b > a else -1) if None not in (a, b) and a != b else 0
        left = a + trend * val(D, x - 1) if None not in (a, val(D, x - 1)) and trend else None
        right = b - trend * val(D, x) if None not in (b, val(D, x)) and trend else None
        mir = val(S, 360 - x) if x % 180 else None
        ev = [e for e in (left, right, mir) if e is not None]
        if x % 180 == 0 and v == 0:
            continue  # 表首 0 度
        sup = lambda c, tol: sum(1 for e in ev if abs(e - c) < tol)
        cands = sorted(set(round(e / unit) * unit for e in ev), key=lambda c: -sup(c, unit))
        best = cands[0] if cands and sup(cands[0], unit) >= 2 else None
        if v is None:
            verdict = '读不清：应作 %s' % F(best if best is not None else (ev[0] if ev else None), unit)
            if best is not None: fixed[x] = best
        elif sup(v, unit) >= 2:
            continue
        elif best is not None and abs(best - v) >= unit:
            fixed[x] = best
            verdict = ('应作 %s（%d 路证据合）' % (F(best, unit), sup(best, unit))) if abs(best - v) > unit else ('差 1：%d 路证据作 %s（两说并存）' % (sup(best, unit), F(best, unit)))
        elif all(abs(e - v) <= unit for e in ev):
            continue  # 各路相差不过 1，进位
        else:
            verdict = '证据不一（须看图）'
        out.append((title, '加減差', gname(x), S[x][1], S[x][2], S[x][3], F(left, unit), F(right, unit), F(mir, unit), verdict))
    val0 = val
    val = lambda T, x: (fixed.get(x % 360, val0(T, x)) if T is S else val0(T, x))
    # 加減分：与前后加減差之差、与对称位加減分比
    for x in sorted(D):
        d = D[x][0]; a, b = val(S, x), val(S, x + 1)
        if None in (d, a, b):
            if d is None:
                out.append((title, '加減分', gname(x), D[x][1], D[x][2], D[x][3], '', F(abs(b - a), unit) if None not in (a, b) else '—', '', '读不清：应作 %s' % (F(abs(b - a), unit) if None not in (a, b) else '?')))
            continue
        diff = abs(b - a); md = val(D, 359 - x)
        if abs(diff - d) <= unit:
            continue  # 差 1 为进位
        if md is not None and abs(md - diff) < unit:
            verdict = '应作 %s（相邻差与对称位加減分合）' % F(diff, unit)
        else:
            verdict = ('应作 %s（相邻差；对称位加減分 %s）' % (F(diff, unit), F(md, unit))) if md is None or abs(md - d) >= unit else '与相邻差不合 %s，对称位同印本（两说并存）' % F(diff - d, unit)
        out.append((title, '加減分', gname(x), D[x][1], D[x][2], D[x][3], '', F(diff, unit), F(md, unit), verdict))
    # 第三栏（比敷分／遠近度）：对称位与相邻平滑
    for x in sorted(T3):
        v = T3[x][0]; mir = val(T3, 360 - x) if x % 180 else None
        a, b = val(T3, x - 1), val(T3, x + 1)
        smooth = (a + b) / 2 if None not in (a, b) else None
        if v is None:
            out.append((title, third[0], gname(x), T3[x][1], T3[x][2], T3[x][3], F(smooth, unit), '', F(mir, unit), '读不清：应作约 %s' % F(mir if mir is not None else smooth, unit)))
            continue
        bad_m = mir is not None and abs(mir - v) >= unit
        bad_s = smooth is not None and abs(smooth - v) > 1.6 * unit + abs(b - a) / 2
        if not (bad_m or bad_s):
            continue
        if bad_m and smooth is not None and abs(mir - smooth) <= abs(v - smooth):
            verdict = '应作 %s（对称位，近邻平滑亦近）' % F(mir, unit) if abs(mir - v) > unit else '差 1：对称位 %s（两说并存）' % F(mir, unit)
        elif bad_m:
            verdict = '印本近平滑，对称位 %s 疑误' % F(mir, unit)
        else:
            verdict = '与近邻平滑不合（须看图）'
        out.append((title, third[0], gname(x), T3[x][1], T3[x][2], T3[x][3], '平滑 ' + F(smooth, unit), '', F(mir, unit), verdict))

for r in out:
    print('\t'.join(str(c) for c in r))
print('合计', len(out), file=sys.stderr)
