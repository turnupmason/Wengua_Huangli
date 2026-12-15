# B091《地理铅弹子砂水要诀》逐页渲染（每张 PDF 页是横向双页扫描，切成右、左两半）
# 用法：python -P render.py <pdf> <输出目录> [倍率=2.0] [起页 止页]
# 输出：pNNN.png（整页）、pNNN_R.png（右半＝先读）、pNNN_L.png（左半）；竖排书自右向左读
import sys, os, hashlib
import pymupdf as fitz

pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
EXPECT = '9e0f8adf54137091e6dc17d7fda4557443e72f3fc4d59d5afd172380611f410b'
assert hashlib.sha256(open(pdf, 'rb').read()).hexdigest() == EXPECT, 'sha256 不符，不是台账所记文件'
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
assert doc.page_count == 232
a = int(sys.argv[4]) if len(sys.argv) > 4 else 1
b = int(sys.argv[5]) if len(sys.argv) > 5 else doc.page_count
for n in range(a, b + 1):
    pg = doc[n - 1]
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY)
    pix.save(f'{out}/p{n:03d}.png')
    w, h = pg.rect.width, pg.rect.height
    for tag, clip in (('R', fitz.Rect(w / 2 - 10, 0, w, h)), ('L', fitz.Rect(0, 0, w / 2 + 10, h))):
        pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY, clip=clip).save(f'{out}/p{n:03d}_{tag}.png')
print('ok', a, b)
