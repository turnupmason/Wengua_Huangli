# B080 页脚页码逐页核对：把每页底部左右角（页码所在）裁下，按 PDF 页号拼成大图，目读页码与「书页 = PDF 页 − 15」逐页比对。
# 用法：python -X utf8 -P -E footer_montage.py <pdf> <outdir> [每图页数=40]
# 目读结果写在 docs/sources/books/B080.md 第一节「页码逐页核对」。
import sys, os, io, pymupdf
from PIL import Image, ImageDraw

pdf, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 40
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
tiles = []
for i, pg in enumerate(doc):
    r = pg.rect
    parts = []
    for x0, x1 in ((0.0, 0.22), (0.78, 1.0)):
        clip = pymupdf.Rect(r.width * x0, r.height * 0.88, r.width * x1, r.height * 0.995)
        parts.append(Image.open(io.BytesIO(pg.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6), clip=clip).tobytes('png'))))
    w = sum(p.width for p in parts) + 70
    h = max(p.height for p in parts)
    t = Image.new('RGB', (w, h), 'white')
    ImageDraw.Draw(t).text((2, 2), f'p{i + 1:03d}\n={i + 1 - 15}', fill='red')
    x = 70
    for p in parts:
        t.paste(p, (x, 0)); x += p.width
    tiles.append(t)
cols = 4
for s in range(0, len(tiles), per):
    chunk = tiles[s:s + per]
    tw, th = chunk[0].width, chunk[0].height
    rows = (len(chunk) + cols - 1) // cols
    m = Image.new('RGB', (tw * cols, th * rows), 'white')
    for k, t in enumerate(chunk):
        m.paste(t, ((k % cols) * tw, (k // cols) * th))
    fn = os.path.join(out, f'footer_{s + 1:03d}-{s + len(chunk):03d}.png')
    m.save(fn); print(fn, m.size)
