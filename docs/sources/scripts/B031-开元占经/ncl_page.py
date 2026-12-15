"""B031 NCL 本：把指定 PDF 页的原图（嵌入 JPEG 原分辨率）存成 PNG，可选放大与裁切，供人眼核读。
用法：python -X utf8 -P -E ncl_page.py <pdf> <输出目录> <页号,页号,...> [放大=1] [x0,y0,x1,y1 比例裁切]
多页时上下拼成一张 pNNN-MMM.png。草稿图不进 Git。"""
import sys, fitz
from PIL import Image, ImageDraw
pdf, out, pages = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")]
S = float(sys.argv[4]) if len(sys.argv) > 4 else 1
box = [float(v) for v in sys.argv[5].split(",")] if len(sys.argv) > 5 else [0, 0, 1, 1]
d = fitz.open(pdf)
ims = []
for p in pages:
    pix = fitz.Pixmap(d, d[p - 1].get_images()[0][0])
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples) if pix.n == 3 else Image.frombytes("RGB", (pix.width, pix.height), fitz.Pixmap(fitz.csRGB, pix).samples)
    w, h = im.size
    im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    im = im.resize((int(im.width * S), int(im.height * S)))
    ImageDraw.Draw(im).text((4, 4), f"PDF {p}", fill="red")
    ims.append(im)
M = Image.new("RGB", (max(i.width for i in ims), sum(i.height for i in ims)), "white")
y = 0
for i in ims:
    M.paste(i, (0, y)); y += i.height
M.save(f"{out}/p{pages[0]:03d}-{pages[-1]:03d}.png")
