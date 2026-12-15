# 对勘本 PDF 逐页核页脚：每页取下部左右两角（书名、卷次、书页码竖排；奇页在左、偶页在右），16 页一张 4×4 拼图，供逐页读页码。
# 各页尺寸不一（封面 178×269pt，正文约 392×576pt），按每页自身尺寸取比例。
# 用法：python3 -X utf8 -P -E footer_strips.py <pdf> <起页> <止页> <输出目录>
import io, os, sys
import pymupdf as fitz
from PIL import Image, ImageDraw
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
def crop(p, x0, x1, y0=0.50, y1=0.74):
    r = p.rect; z = 1400 / r.height
    pm = p.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(x0 * r.width, y0 * r.height, x1 * r.width, y1 * r.height))
    return Image.open(io.BytesIO(pm.tobytes('png'))).convert('L')
for s in range(a, b + 1, 16):
    pages = list(range(s, min(s + 16, b + 1))); tiles = []
    for n in pages:
        L, R = crop(d[n - 1], 0.04, 0.24), crop(d[n - 1], 0.76, 0.96)
        t = Image.new('L', (L.width + R.width + 10, max(L.height, R.height) + 18), 255)
        t.paste(L, (0, 18)); t.paste(R, (L.width + 10, 18)); ImageDraw.Draw(t).text((2, 2), f'p{n}', fill=0)
        tiles.append(t)
    w = max(t.width for t in tiles); h = max(t.height for t in tiles)
    sheet = Image.new('L', (w * 4 + 12, h * ((len(tiles) + 3) // 4)), 200)
    for k, t in enumerate(tiles): sheet.paste(t, ((k % 4) * (w + 4), (k // 4) * h))
    sheet.save(os.path.join(out, f'foot_{pages[0]:03d}-{pages[-1]:03d}.png'))
print('foot', a, b)
