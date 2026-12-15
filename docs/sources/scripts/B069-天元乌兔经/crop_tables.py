# B069 表格裁图：二十四山表（PDF 23–34 页）、客星 27 图（PDF 72–85 页）各半页表格区放大拼图，供逐格转录对图
# 用法：python -X utf8 -P -E crop_tables.py <pdf> <输出目录>
import sys, os, pymupdf as f
from PIL import Image, ImageDraw
pdf, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); d = f.open(pdf)
def half(i, tag, y0, y1, S=1.5):
    p = d[i]; W = p.rect.width / 2; x0 = W if tag == 'R' else 0
    pm = p.get_pixmap(matrix=f.Matrix(S, S), clip=f.Rect(x0, y0, x0 + W, y1), colorspace=f.csGRAY)
    im = Image.frombytes('L', (pm.width, pm.height), pm.samples); ImageDraw.Draw(im).text((4, 4), f'P{i}{tag}', fill=0); return im
def sheet(items, name):
    ims = [half(*a) for a in items]; w = max(i.width for i in ims); h = max(i.height for i in ims)
    sh = Image.new('L', (w * 2, h * ((len(ims) + 1) // 2)), 255)
    for k, im in enumerate(ims): sh.paste(im, ((k % 2) * w, (k // 2) * h))
    sh.save(f'{out}/{name}.png')
seq = [(i, t) for i in range(23, 35) for t in 'RL']          # 书页 42–65
for k in range(0, 24, 4): sheet([(i, t, 70, 410) for i, t in seq[k:k + 4]], f'shan{k:02d}')
seq = [(i, t) for i in range(72, 86) for t in 'RL'][:27]       # 书页 20–46（27 图）
for k in range(0, 27, 4): sheet([(i, t, 60, 480) for i, t in seq[k:k + 4]], f'kx{k:02d}')
