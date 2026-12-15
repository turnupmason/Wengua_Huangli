# 道藏本逐页核页码：每页只裁顶部版框题（「目錄下第N」「序第N」等在每叶前半面顶端），每 20 页竖排拼一张，逐张看图记页码对应。
# 用法：python3 -X utf8 -P -E header_strips.py <pdf> <outdir> [每张页数=20] [裁顶比例=0.11] [zoom=1.0]
import sys, os, io, pymupdf
from PIL import Image, ImageDraw
pdf, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 20
frac = float(sys.argv[4]) if len(sys.argv) > 4 else 0.11
zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
for s in range(0, doc.page_count, per):
    ims = []
    for n in range(s, min(s + per, doc.page_count)):
        r = doc[n].rect
        pix = doc[n].get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=pymupdf.Rect(0, 0, r.x1, r.y1 * frac))
        im = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
        lab = Image.new('RGB', (60, im.height), 'white'); ImageDraw.Draw(lab).text((5, im.height // 3), f'p{n + 1}', fill='red')
        row = Image.new('RGB', (im.width + 60, im.height), 'white'); row.paste(lab, (0, 0)); row.paste(im, (60, 0))
        ims.append(row)
    w = max(i.width for i in ims); m = Image.new('RGB', (w, sum(i.height for i in ims)), 'white'); y = 0
    for i in ims:
        m.paste(i, (0, y)); y += i.height
    m.save(os.path.join(out, f's{s + 1:03d}-{s + len(ims):03d}.png'))
print(doc.page_count, 'pages')
