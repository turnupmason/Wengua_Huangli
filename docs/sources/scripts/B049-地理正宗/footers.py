"""B049《地理正宗》上冊：S1 页码逐页核——裁出每页左右两边各 22% 的竖条（版心在折口一侧：
奇数叶在左、偶数叶在右，竖排书名、卷、篇，下端是叶次），每 N 页并排拼一张图（上方标 PDF 页号），
供逐页看图对 books/B049.md 第四节。
用法：python3 -X utf8 -P -E footers.py <pdf> <outdir> [每图页数=8] [zoom=1.1] [frac=0.22]
输出：<outdir>/ban-p001-p008.png …（不进 Git）"""
import sys, os, fitz
from PIL import Image, ImageDraw

pdf, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 8
z = float(sys.argv[4]) if len(sys.argv) > 4 else 1.1
f = float(sys.argv[5]) if len(sys.argv) > 5 else 0.22
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
n = doc.page_count
for a in range(1, n + 1, per):
    b = min(a + per - 1, n)
    tiles = []
    for i in range(a, b + 1):
        r = doc[i - 1].rect
        parts = []
        for x0, x1 in ((0, f), (1 - f, 1)):
            pm = doc[i - 1].get_pixmap(matrix=fitz.Matrix(z, z),
                                       clip=fitz.Rect(r.x0 + r.width * x0, r.y0, r.x0 + r.width * x1, r.y1))
            parts.append(Image.frombytes('RGB', (pm.width, pm.height), pm.samples))
        t = Image.new('RGB', (parts[0].width + parts[1].width + 6, parts[0].height + 16), 'white')
        ImageDraw.Draw(t).text((4, 2), f'p{i:03d}  L | R', fill='red')
        t.paste(parts[0], (0, 16))
        t.paste(parts[1], (parts[0].width + 6, 16))
        ImageDraw.Draw(t).line((parts[0].width + 3, 16, parts[0].width + 3, t.height), fill='orange')
        tiles.append(t)
    W = sum(t.width + 10 for t in tiles)
    H = max(t.height for t in tiles)
    im = Image.new('RGB', (W, H), 'white')
    x = 0
    for t in tiles:
        im.paste(t, (x, 0))
        ImageDraw.Draw(im).line((x + t.width + 5, 0, x + t.width + 5, H), fill='blue', width=2)
        x += t.width + 10
    im.save(os.path.join(out, f'ban-p{a:03d}-p{b:03d}.png'))
print('pages', n, 'images', (n + per - 1) // per)
