"""B093 S1 页脚核对：把每页底部页码条裁出，拼成带 PDF 页号标签的长图（每张 24 页），供逐页看图核「书页 ＝ PDF 页 − 5」。

用法：python -X utf8 -P -E footer_montage.py <PDF> <输出目录>
输出含原书图像，放草稿区，不进 Git。看图读出的页码写进 footer_read.txt（本目录），再跑 footer_check.py 断言。
"""
import sys, pathlib
import pymupdf as fitz
from PIL import Image, ImageDraw

pdf, out = sys.argv[1], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
doc = fitz.open(pdf)
assert doc.page_count == 272
strips = []
for i in range(6, 270):  # 正文书页 1–264 所在 PDF 页
    pg = doc[i - 1]
    r = pg.rect
    clip = fitz.Rect(r.x0, r.y1 - r.height * 0.09, r.x1, r.y1)  # 页码在底边
    pix = pg.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=clip, colorspace=fitz.csGRAY)
    im = Image.frombytes('L', (pix.width, pix.height), pix.samples)
    lab = Image.new('L', (im.width + 90, im.height), 255)
    lab.paste(im, (90, 0))
    ImageDraw.Draw(lab).text((4, im.height // 3), f'p{i:03d}', fill=0)
    strips.append(lab)
for k in range(0, len(strips), 24):
    grp = strips[k:k + 24]
    W = max(s.width for s in grp)
    H = sum(s.height for s in grp)
    m = Image.new('L', (W, H), 255)
    y = 0
    for s in grp:
        m.paste(s, (0, y)); y += s.height
    m.save(out / f'footer_{k // 24:02d}.png')
print(len(strips), 'strips ->', out)
