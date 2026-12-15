"""S1 版心核对：把每个 PDF 页上下两栏的版心（「道門定制 卷X 第N」）与右下角影印页码裁出，12 页拼一张图，供逐页看图核对。
用法：python -X utf8 -P -E banxin_sheet.py <render.py 输出目录> <输出目录>
裁切比例按 2.5 倍渲染（1346×1828）定；个别页版心偏移时调 BOX。"""
import sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
BOX_TOP = (0.30, 0.095, 0.68, 0.150)
BOX_BOT = (0.30, 0.525, 0.68, 0.580)
BOX_NUM = (0.895, 0.80, 0.975, 0.975)
def crop(im, b):
    W, H = im.size
    return im.crop((int(b[0]*W), int(b[1]*H), int(b[2]*W), int(b[3]*H)))
pages = sorted(f for f in os.listdir(src) if f.startswith('p') and f.endswith('.png'))
for s in range(0, len(pages), 12):
    rows = []
    for f in pages[s:s+12]:
        im = Image.open(os.path.join(src, f)).convert('L')
        t, b, n = crop(im, BOX_TOP), crop(im, BOX_BOT), crop(im, BOX_NUM)
        n = n.resize((n.width//2, n.height//2))
        h = max(t.height, n.height)
        row = Image.new('L', (90 + t.width + b.width + n.width + 30, h), 255)
        ImageDraw.Draw(row).text((5, 10), f[1:4], fill=0)
        row.paste(t, (90, 0)); row.paste(b, (90 + t.width + 10, 0)); row.paste(n, (90 + t.width + b.width + 25, 0))
        rows.append(row)
    sheet = Image.new('L', (max(r.width for r in rows), sum(r.height + 4 for r in rows)), 200)
    y = 0
    for r in rows:
        sheet.paste(r, (0, y)); y += r.height + 4
    sheet.save(os.path.join(out, f"bx{s//12+1:02d}.png"))
print("sheets", (len(pages)+11)//12)
