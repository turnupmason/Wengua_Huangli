# B033 按页面比例裁图（S6 复读用）：python -X utf8 -P -E pz.py <册> <页> <fx0> <fy0> <fx1> <fy1> <输出.png> [放大=10]
# 坐标为页面宽高的比例（0–1），可由整页预览图像素÷图宽／图高得出。AI 录入整理；创始人 2026-12-06 授权默认审定。图不进 Git。
import sys, os, pymupdf as fitz
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cellcrop import PDF
v, p = int(sys.argv[1]), int(sys.argv[2]); f = list(map(float, sys.argv[3:7])); out = sys.argv[7]
z = float(sys.argv[8]) if len(sys.argv) > 8 else 10
pg = fitz.open(PDF % v)[p - 1]; R = pg.rect
pm = pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(f[0] * R.width, f[1] * R.height, f[2] * R.width, f[3] * R.height), colorspace=fitz.csGRAY)
pm.save(out); print(out, pm.width, pm.height)
