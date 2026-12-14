# B066 裁图放大：python -X utf8 -P -E crop.py <pdf> <out.png> <page> <x0> <y0> <x1> <y1> [zoom]
# 坐标为整页比例 0–1（左上为 0,0）。图只放草稿区。
import sys, fitz
pdf, out, p = sys.argv[1], sys.argv[2], int(sys.argv[3])
x0, y0, x1, y1 = map(float, sys.argv[4:8]); zoom = float(sys.argv[8]) if len(sys.argv) > 8 else 4
pg = fitz.open(pdf)[p - 1]; r = pg.rect
pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=fitz.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)).save(out)
