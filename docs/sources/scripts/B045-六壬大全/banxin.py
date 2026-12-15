# 刻本逐页对版心：把每页版心（中缝）裁出拼成长图，便于逐页核卷名、篇名、叶数。
# 用法：python -X utf8 -P -E banxin.py <PDF> <输出png> <起页> <止页> [zoom=3]
import sys
import pymupdf as fitz
from PIL import Image
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 3
d = fitz.open(pdf); strips = []
for i in range(a, b + 1):
    r = d[i - 1].rect
    clip = fitz.Rect(r.x0 + r.width * 0.45, r.y0 + r.height * 0.18, r.x0 + r.width * 0.55, r.y1 - r.height * 0.02)
    pm = d[i - 1].get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip)
    strips.append(Image.frombytes('RGB', (pm.width, pm.height), pm.samples))
h = max(s.height for s in strips); w = sum(s.width for s in strips) + 4 * len(strips)
im = Image.new('RGB', (w, h), 'white'); x = w
for s in strips:  # 右起：先出的页在右
    x -= s.width + 4; im.paste(s, (x, 0))
im.save(out); print(out, im.size)
