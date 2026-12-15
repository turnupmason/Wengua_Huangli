# B091 局部放大：从 PDF 直接按更高倍率渲染某页某半的一段（看小字、图中注字用）
# 用法：python -P zoom.py <pdf> <输出目录> <PDF页> <R|L> <上沿0-1> <下沿0-1> [倍率=3.5]
# 例：python -P zoom.py 书.pdf out 120 R 0 0.5   → out/z120R_0.00-0.50.png（右半上半页）
import sys, os
import pymupdf as fitz

pdf, out, n, half, y0, y1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], float(sys.argv[5]), float(sys.argv[6])
zoom = float(sys.argv[7]) if len(sys.argv) > 7 else 3.5
assert half in ('R', 'L') and 0 <= y0 < y1 <= 1
os.makedirs(out, exist_ok=True)
pg = fitz.open(pdf)[n - 1]
w, h = pg.rect.width, pg.rect.height
x0, x1 = (w / 2 - 10, w) if half == 'R' else (0, w / 2 + 10)
clip = fitz.Rect(x0, h * y0, x1, h * y1)
f = f'{out}/z{n:03d}{half}_{y0:.2f}-{y1:.2f}.png'
pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY, clip=clip).save(f)
print(f)
