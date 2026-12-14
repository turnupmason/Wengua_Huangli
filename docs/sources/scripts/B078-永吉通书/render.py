# B078《永吉通书》扫描本渲染：按书页出半页 PNG（AI 编写；创始人 2026-12-06 授权默认审定）
# 用法：python -X utf8 -P -E render.py <pdf> <outdir> <书页…> [--zoom 3] [--crop y0,y1]
#   书页 n → PDF 第 p 页：n 偶数 p=(n+2)/2 取右半；n 奇数 p=(n+1)/2 取左半（PDF p = 书页 2p−2 右、2p−1 左）。
#   --crop 0.0,0.5 只取半页的上半（比例），小字放大看。
import sys, fitz
args = sys.argv[1:]
zoom, crop = 3.0, (0.0, 1.0)
if '--zoom' in args: i = args.index('--zoom'); zoom = float(args[i + 1]); del args[i:i + 2]
if '--crop' in args: i = args.index('--crop'); crop = tuple(map(float, args[i + 1].split(','))); del args[i:i + 2]
pdf, out, pages = args[0], args[1], args[2:]
doc = fitz.open(pdf)
def book_to_pdf(n):
    return ((n + 2) // 2, 'R') if n % 2 == 0 else ((n + 1) // 2, 'L')
for spec in pages:
    lo, _, hi = spec.partition('-')
    for n in range(int(lo), int(hi or lo) + 1):
        p, side = book_to_pdf(n)
        pg = doc[p - 1]; r = pg.rect
        x0, x1 = (r.x0 + r.width / 2, r.x1) if side == 'R' else (r.x0, r.x0 + r.width / 2)
        y0, y1 = r.y0 + r.height * crop[0], r.y0 + r.height * crop[1]
        pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=fitz.Rect(x0, y0, x1, y1))
        tag = '' if crop == (0.0, 1.0) else f'_{int(crop[0]*100)}-{int(crop[1]*100)}'
        pix.save(f'{out}/b{n:03d}{tag}.png')
        print(f'书页 {n} = PDF {p}{side} -> b{n:03d}{tag}.png {pix.width}x{pix.height}')
