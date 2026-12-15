# 把道藏本连续 4 页拼成 2×2 一张图（右上为前页，按古籍右起顺序：右上、左上、右下、左下），便于逐页看目录。
# 用法：python -X utf8 -P -E montage.py <pdf> <outdir> <起页> <止页> [zoom=1.2]
import sys, os, io, pymupdf
from PIL import Image
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 1.2
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
for s in range(a, b + 1, 4):
    ims = [Image.open(io.BytesIO(doc[n - 1].get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).tobytes('png')))
           for n in range(s, min(s + 4, b + 1))]
    w, h = max(i.width for i in ims), max(i.height for i in ims)
    m = Image.new('RGB', (2 * w, 2 * h), 'white')
    for k, im in enumerate(ims):
        m.paste(im, ((1 - k % 2) * w, (k // 2) * h))
    m.save(os.path.join(out, f'm{s:03d}-{s + len(ims) - 1:03d}.png'))
