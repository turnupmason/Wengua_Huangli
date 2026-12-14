# 版心叶码格子图：python -X utf8 -P -E folio2.py <pdf> <out.png> <first> <last> [y0 y1]
# 每页取左缘、右缘叶码一小块（y 0.64–0.80），每行 8 页，格上写 PDF 页号。图只放草稿区。
import sys, fitz
from PIL import Image, ImageDraw
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
Y0, Y1 = (float(sys.argv[5]), float(sys.argv[6])) if len(sys.argv) > 6 else (0.64, 0.80)  # 版心叶码所在高度，各段不同
d = fitz.open(pdf); cells = []
for p in range(a, b + 1):
    pg = d[p - 1]; r = pg.rect; pair = []
    for x0, x1 in ((0.0, 0.03), (0.968, 1.0)):
        pix = pg.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(r.width * x0, r.height * Y0, r.width * x1, r.height * Y1))
        pair.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
    w = pair[0].width + pair[1].width + 10; h = max(x.height for x in pair) + 22
    c = Image.new("RGB", (w, h), "white"); c.paste(pair[0], (0, 22)); c.paste(pair[1], (pair[0].width + 10, 22))
    ImageDraw.Draw(c).text((2, 2), f"{p}", fill="red"); cells.append(c)
cols = 8; cw = max(c.width for c in cells) + 8; ch = max(c.height for c in cells) + 8
im = Image.new("RGB", (cw * cols, ch * ((len(cells) + cols - 1) // cols)), (200, 200, 200))
for i, c in enumerate(cells): im.paste(c, ((i % cols) * cw, (i // cols) * ch))
im.save(out)
