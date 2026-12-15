# 版心页码条拼图：python -X utf8 -P -E folio.py <pdf> <out.png> <first> <last>
# 每个 PDF 页取左缘（左半页版心）与右缘（右半页版心）两条，横向拼成一张，便于逐页核对版心页码。图只放草稿区。
import sys, fitz
from PIL import Image
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
d = fitz.open(pdf); strips = []
for p in range(a, b + 1):
    pg = d[p - 1]; r = pg.rect
    for x0, x1 in ((0.0, 0.045), (0.955, 1.0)):
        pix = pg.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(r.width * x0, r.height * 0.15, r.width * x1, r.height * 0.95))
        strips.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
    strips.append(Image.new("RGB", (6, strips[-1].height), (255, 0, 0)))  # 红线分页
W = sum(s.width for s in strips); H = max(s.height for s in strips)
im = Image.new("RGB", (W, H), "white"); x = 0
for s in strips: im.paste(s, (x, 0)); x += s.width
im.save(out)
