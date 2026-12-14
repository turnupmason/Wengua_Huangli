# B084 S1：逐页页脚核对用图。把每页底部页码区（左下、右下）按墨迹裁出，40 页拼一张，标上 PDF 页号。
# 用法：python3 -X utf8 -P -E s1_footers.py <择吉通书.pdf 路径> <输出目录>
# （Mac：/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/择吉通书.pdf）
# 输出 footers_NN.png（人看图读页码，结果写在 books/B084.md 第一节「页脚逐页核对」），并打印 sha256、字节数、页数。
import pymupdf, hashlib, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
PDF, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
raw = open(PDF, 'rb').read()
print('bytes', len(raw), 'sha256', hashlib.sha256(raw).hexdigest())
doc = pymupdf.open(PDF); print('pages', len(doc))
Z = 2.0
font = next((ImageFont.truetype(f, 22) for f in ('/System/Library/Fonts/Supplemental/Arial.ttf', r'C:\Windows\Fonts\arial.ttf') if os.path.exists(f)), ImageFont.load_default())
tiles = []
for i in range(1, len(doc) + 1):
    pg = doc[i - 1]; r = pg.rect
    clip = pymupdf.Rect(0, r.height * 0.85, r.width, r.height * 0.985)
    pm = pg.get_pixmap(matrix=pymupdf.Matrix(Z, Z), clip=clip, colorspace=pymupdf.csGRAY)
    a = np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.width)
    w = a.shape[1]; parts = []
    for x0, x1 in ((0, int(w * 0.32)), (int(w * 0.68), w)):
        sub = a[:, x0:x1]; ink = (sub < 110).sum(axis=1)
        rows = [y for y in range(len(ink)) if ink[y] > 0]
        # 页码是该区最下面一团墨：自最低墨行往上，遇到连续 8 行空白即止；少于 15 个墨点或矮于 10 行的团（污点、扫描横线）跳过
        crop = None
        while rows:
            y1 = rows[-1]; y0 = y1
            while y0 > 0 and any(ink[max(y0 - 8, 0):y0]): y0 -= 1
            blk = sub[y0:y1 + 1]
            if (blk < 110).sum() >= 15 and y1 - y0 >= 10:  # 矮于 10 行的是扫描横线或污点
                xs = np.nonzero((blk < 110).any(axis=0))[0]
                crop = Image.fromarray(sub[max(y0 - 4, 0):y1 + 5, max(xs.min() - 6, 0):xs.max() + 7].copy()); break
            rows = [y for y in rows if y < y0]
        if crop is None: parts.append(Image.new('L', (60, 40), 255)); continue
        if crop.height > 0: crop = crop.resize((max(1, crop.width * 56 // crop.height), 56))
        if crop.width > 220: crop = crop.resize((220, max(1, crop.height * 220 // crop.width)))
        parts.append(crop)
    t = Image.new('L', (560, 70), 255); d = ImageDraw.Draw(t)
    d.text((4, 22), f'p{i}', fill=0, font=font)
    t.paste(parts[0], (80, 5)); t.paste(parts[1], (330, 5))
    d.line((310, 0, 310, 70), fill=128); d.line((0, 69, 560, 69), fill=128)
    tiles.append(t)
for s in range(0, len(tiles), 40):
    grp = tiles[s:s + 40]; sheet = Image.new('L', (560 * 2, 70 * 20), 255)
    for k, t in enumerate(grp): sheet.paste(t, ((k // 20) * 560, (k % 20) * 70))
    sheet.save(os.path.join(out, f'footers_{s // 40 + 1:02d}.png'))
print('sheets', (len(tiles) + 39) // 40)
