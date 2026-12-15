# B033 疑格复读看图（S6）：按外框等分竖栏，裁第 col 栏（右起 1）在外框高度 y0–y1（0–1）一段，高倍渲染存 PNG。
# 用法：python -X utf8 -P -E look.py <册> <页> <栏|x0-x1> <页内栏数> <y0> <y1> <输出.png> [放大=9] [两侧邻栏=0]
#   栏可写页宽比例「0.47-0.55」（有表头栏、竖栏不等分时）
# 例：look.py 1 144 4 9 .62 .85 out.png   （第一册 p144 右起第 4 栏下部）。图放草稿区，不进 Git。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf as fitz
from cellcrop import frame

v, p = map(int, sys.argv[1:3]); col = sys.argv[3]; ncol = int(sys.argv[4]); y0, y1 = map(float, sys.argv[5:7]); out = sys.argv[7]
z = float(sys.argv[8]) if len(sys.argv) > 8 else 9
nb = int(sys.argv[9]) if len(sys.argv) > 9 else 0
A, pg, x0, x1, fy0, fy1 = frame(v, p)
s = 2.0; cw = (x1 - x0) / ncol; fh = fy1 - fy0
if '-' in col:  # 栏写成页宽比例「0.47-0.55」（印本有表头栏、竖栏不等分时用）
    fa, fb = map(float, col.split('-')); W = pg.rect.width
    clip = fitz.Rect(fa * W, (fy0 + y0 * fh) / s - 2, fb * W, (fy0 + y1 * fh) / s + 2)
else:
    col = int(col); xa = x1 - (col + nb) * cw; xb = x1 - (col - 1 - nb) * cw
    clip = fitz.Rect(max(0, xa / s - 2), (fy0 + y0 * fh) / s - 2, xb / s + 2, (fy0 + y1 * fh) / s + 2)
pm = pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip, colorspace=fitz.csGRAY)
pm.save(out); print(out, pm.width, pm.height)
