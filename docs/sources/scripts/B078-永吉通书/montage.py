# B078 逐页覆盖核对用：把若干 PDF 整页（每页＝书页 2p−2 右、2p−1 左）按缩放竖排拼成一张图（AI 编写；创始人 2026-12-06 授权默认审定）
# 用法：python -X utf8 -P -E montage.py <pdf> <out.png> <PDF起页> <PDF止页> [--zoom 0.55]
import sys, fitz
a = sys.argv[1:]
zoom = 0.55
if '--zoom' in a: i = a.index('--zoom'); zoom = float(a[i + 1]); del a[i:i + 2]
pdf, out, p0, p1 = a[0], a[1], int(a[2]), int(a[3])
doc = fitz.open(pdf)
pix = [doc[p - 1].get_pixmap(matrix=fitz.Matrix(zoom, zoom)) for p in range(p0, p1 + 1)]
W, H = max(x.width for x in pix), sum(x.height for x in pix)
canvas = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, W, H), False); canvas.clear_with(255)
y = 0
for x in pix:
    x = fitz.Pixmap(fitz.csRGB, x) if x.n != 3 or x.alpha else x
    x.set_origin(0, y); canvas.copy(x, x.irect); y += x.height
canvas.save(out); print(out, W, H)
