"""B055《道门定制》渲染：PDF 每页 → PNG（草稿目录，不进 Git）。
用法：python -X utf8 -P -E render.py <道门定制.pdf> <输出目录> [zoom=2.5] [页起 页止]
另渲染《元始上真众仙记》同法，第二参数换目录即可。"""
import sys, os
import pymupdf
pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.5
d = pymupdf.open(pdf)
a = int(sys.argv[4]) if len(sys.argv) > 4 else 1
b = int(sys.argv[5]) if len(sys.argv) > 5 else d.page_count
os.makedirs(out, exist_ok=True)
for i in range(a - 1, b):
    d[i].get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).save(os.path.join(out, f"p{i+1:03d}.png"))
print("rendered", b - a + 1, "pages of", d.page_count)
