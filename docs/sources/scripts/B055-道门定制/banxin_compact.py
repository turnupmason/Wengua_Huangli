"""S1 版心核对（紧凑版）：每行＝一个 PDF 页：页号｜上栏版心｜下栏版心｜右下影印页码（转横），30 页一张。
用法：python -X utf8 -P -E banxin_compact.py <页图目录(2.5倍)> <输出目录> <页号,页号,...|all>"""
import sys, os
from PIL import Image, ImageDraw
src, out, sel = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
pages = list(range(1, 163)) if sel == 'all' else [int(x) for x in sel.split(',')]
def crop(im, b):
    W, H = im.size
    return im.crop((int(b[0]*W), int(b[1]*H), int(b[2]*W), int(b[3]*H)))
for s in range(0, len(pages), 30):
    rows = []
    for p in pages[s:s+30]:
        im = Image.open(os.path.join(src, f"p{p:03d}.png")).convert('L')
        t = crop(im, (0.30, 0.105, 0.66, 0.140)); b = crop(im, (0.30, 0.535, 0.66, 0.570))
        n = crop(im, (0.93, 0.83, 0.975, 0.975)).rotate(90, expand=True)
        k = 0.55
        t, b, n = [x.resize((int(x.width*k), int(x.height*k))) for x in (t, b, n)]
        h = max(t.height, n.height)
        row = Image.new('L', (50 + t.width + b.width + n.width + 30, h), 255)
        ImageDraw.Draw(row).text((4, 6), str(p), fill=0)
        row.paste(t, (50, 0)); row.paste(b, (50 + t.width + 10, 0)); row.paste(n, (50 + t.width + b.width + 25, 0))
        rows.append(row)
    sheet = Image.new('L', (max(r.width for r in rows), sum(r.height + 3 for r in rows)), 180)
    y = 0
    for r in rows:
        sheet.paste(r, (0, y)); y += r.height + 3
    sheet.save(os.path.join(out, f"c{s//30+1:02d}.png"))
    print(f"c{s//30+1:02d}", pages[s:s+30])
