"""B031 NCL 本普查：把每个 PDF 页（一张对开书影）左半页的版心条裁出，按页号拼成小图，供人眼读「卷X 葉Y」。
用法：python -X utf8 -P -E ncl_strips.py <pdf> <输出目录> <起页> <止页> [每图张数=12] [x0=0] [x1=90]
页号 1 起。输出 strips_<起>-<止>.png；每条上方印 PDF 页号。草稿图不进 Git。"""
import sys, fitz
from PIL import Image, ImageDraw
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
per = int(sys.argv[5]) if len(sys.argv) > 5 else 12
x0 = int(sys.argv[6]) if len(sys.argv) > 6 else 0
x1 = int(sys.argv[7]) if len(sys.argv) > 7 else 90
d = fitz.open(pdf)
S = 2
for s in range(a, b + 1, per):
    pages = list(range(s, min(s + per, b + 1)))
    strips = []
    for p in pages:
        pix = fitz.Pixmap(d, d[p - 1].get_images()[0][0])
        im = Image.frombytes("RGB" if pix.n < 4 else "RGBA", (pix.width, pix.height), pix.samples).convert("RGB")
        h = im.height
        c = im.crop((x0, int(h * 0.18), x1, int(h * 0.86))).resize(((x1 - x0) * S, int(h * 0.68) * S))
        strips.append((p, c))
    W = sum(c.width for _, c in strips) + 4 * len(strips)
    H = max(c.height for _, c in strips) + 30
    M = Image.new("RGB", (W, H), "white")
    dr = ImageDraw.Draw(M)
    x = 0
    for p, c in strips:
        dr.text((x + 4, 4), str(p), fill="red")
        M.paste(c, (x, 30))
        x += c.width + 4
    M.save(f"{out}/strips_{pages[0]:03d}-{pages[-1]:03d}.png")
