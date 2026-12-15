# B086《解梦大全》逐页渲染 PNG（扫描本，无文字层），供看图录入与核对。
# 用法：python -X utf8 -P -E docs/sources/scripts/B086-解梦大全/render.py <PDF> <输出目录> [起页 止页] [倍数]
#   页号为 PDF 页（1 起）；默认全书 1–311、1.0 倍（本 PDF 页面 737×984 pt，1.0 倍已够看清正文；小字再用 2 倍）。
# 另：加 --pair 时把相邻两页横拼成一张图（下篇条目页省看图次数用；每页仍各自完整）。
import sys, pymupdf
from pathlib import Path
args = [a for a in sys.argv[1:] if not a.startswith('--')]
pair = '--pair' in sys.argv
pdf, out = args[0], Path(args[1])
a, b = (int(args[2]), int(args[3])) if len(args) >= 4 else (1, 311)
z = float(args[4]) if len(args) >= 5 else 1.0
out.mkdir(parents=True, exist_ok=True)
doc = pymupdf.open(pdf)
assert doc.page_count == 311, doc.page_count
for n in range(a, b + 1):
    doc[n - 1].get_pixmap(matrix=pymupdf.Matrix(z, z)).save(out / f'p{n:03d}.png')
if pair:
    from PIL import Image
    for n in range(a, b + 1, 2):
        ims = [Image.open(out / f'p{k:03d}.png') for k in (n, n + 1) if k <= b]
        w = sum(i.width for i in ims); h = max(i.height for i in ims)
        c = Image.new('RGB', (w, h), 'white'); x = 0
        for i in ims: c.paste(i, (x, 0)); x += i.width
        c.save(out / f'pair{n:03d}.png')
print('rendered', a, b, z)
