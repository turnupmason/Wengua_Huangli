"""B082《玉管照神局》渲染与裁图（复刻用）。
用法：python -X utf8 -P -E B082-render.py <pdf> <outdir> [页 [x0 y0 x1 y1 [宽]]]
- 只给 pdf、outdir：45 页逐页取出原扫描图（4296×6064），按上下两框切开，存 pNNN-a.png（上框）、pNNN-b.png（下框），宽 1800。
- 再给页与比例框（0–1）：裁该页局部，按原图像素放大存 pNNN-crop-…png（看小字用，默认宽 2400）。
同时打印文件字节数、sha256、页数（盘点 S1 用）。
"""
import sys, hashlib, os, io
import fitz
from PIL import Image

pdf, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
b = open(pdf, 'rb').read()
doc = fitz.open(pdf)
print('bytes', len(b), 'sha256', hashlib.sha256(b).hexdigest(), 'pages', doc.page_count)

def img(i):
    x = doc[i].get_images()[0][0]
    return Image.open(io.BytesIO(doc.extract_image(x)['image'])).convert('L')

def save(im, path, w):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(path)

if len(sys.argv) == 3:
    for i in range(doc.page_count):
        im = img(i); W, H = im.size
        save(im.crop((0, 0, W, H // 2)), f'{out}/p{i+1:03d}-a.png', 1800)
        save(im.crop((0, H // 2, W, H)), f'{out}/p{i+1:03d}-b.png', 1800)
else:
    p = int(sys.argv[3]); im = img(p - 1); W, H = im.size
    if len(sys.argv) >= 8:
        x0, y0, x1, y1 = map(float, sys.argv[4:8])
    else:
        x0, y0, x1, y1 = 0, 0, 1, 1
    w = int(sys.argv[8]) if len(sys.argv) > 8 else 2400
    c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    save(c, f'{out}/p{p:03d}-crop-{x0:g}-{y0:g}-{x1:g}-{y1:g}.png', w)
