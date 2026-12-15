# B033 整页预览（定位用）：python -X utf8 -P -E pv.py <册> <页> <输出.png> [放大=2.6]。图不进 Git。
import sys, os, pymupdf as fitz
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cellcrop import PDF
v, p, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
z = float(sys.argv[4]) if len(sys.argv) > 4 else 2.6
pm = fitz.open(PDF % v)[p - 1].get_pixmap(matrix=fitz.Matrix(z, z), colorspace=fitz.csGRAY); pm.save(out); print(out, pm.width, pm.height)
