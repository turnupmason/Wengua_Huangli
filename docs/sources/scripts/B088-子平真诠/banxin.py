# B088 刻本版心叶码拼图：每页左右两缘（半个版心）叶码区放大并排，标 PDF 页号，用于逐页核「卷叶面」。
# 用法：python3 -X utf8 -P -E banxin.py <PDF路径> <起页> <止页> <输出png>
# 叶码区约在 y 500–620 pt；a 面版心在左缘，b 面在右缘。输出不进 Git。
import sys, fitz
from PIL import Image, ImageDraw
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
d = fitz.open(pdf); tiles = []
for p in range(a, b + 1):
    pg = d[p - 1]; w = pg.rect.width; row = []
    for clip in (fitz.Rect(0, 230, 32, 620), fitz.Rect(w - 32, 230, w, 620)):
        px = pg.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=clip, colorspace=fitz.csGRAY)
        row.append(Image.frombytes('L', (px.width, px.height), px.samples))
    t = Image.new('L', (row[0].width * 2 + 16, row[0].height + 24), 255)
    t.paste(row[0], (0, 24)); t.paste(row[1], (row[0].width + 16, 24))
    ImageDraw.Draw(t).text((2, 2), str(p), fill=0); tiles.append(t)
W = sum(t.width + 14 for t in tiles); H = max(t.height for t in tiles)
o = Image.new('L', (W, H), 255); x = 0
for t in tiles: o.paste(t, (x, 0)); x += t.width + 14
o.save(out)
