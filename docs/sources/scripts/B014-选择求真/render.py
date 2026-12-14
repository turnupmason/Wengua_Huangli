# B014 胡晖《精订选择求真》（武陵版 241 PDF 页，每 PDF 页两书页）渲染：整页与左右半页 PNG。
# 用法：python -X utf8 -P -E render.py <pdf> <outdir> [起页 止页] [--zoom 1.6] [--zl]
#   输出 <outdir>/p{PDF页:03d}.png（整页）、p{页}R.png（右半＝书页 PDF×2−2）、p{页}L.png（左半＝书页 PDF×2−1）
#   --zl：竹林书局本（175 页），只出整页 z{页:03d}.png
# 书页右→左读：右半页书页号小。页码对应在 books/B014.md 第一节逐页核过。
import sys, fitz
from pathlib import Path
a = [x for x in sys.argv[1:] if not x.startswith('--')]
zoom = 1.6
if '--zoom' in sys.argv:
    zoom = float(sys.argv[sys.argv.index('--zoom') + 1]); a.remove(str(sys.argv[sys.argv.index('--zoom') + 1]))
pdf, out = a[0], Path(a[1]); out.mkdir(parents=True, exist_ok=True)
d = fitz.open(pdf)
s, e = (int(a[2]), int(a[3])) if len(a) >= 4 else (1, d.page_count)
for n in range(s, e + 1):
    pg = d[n - 1]; r = pg.rect; m = fitz.Matrix(zoom, zoom)
    if '--zl' in sys.argv:
        pg.get_pixmap(matrix=m).save(out / f'z{n:03d}.png'); continue
    pg.get_pixmap(matrix=fitz.Matrix(0.6, 0.6)).save(out / f'p{n:03d}.png')
    half = r.width / 2
    pg.get_pixmap(matrix=m, clip=fitz.Rect(half, 0, r.width, r.height)).save(out / f'p{n:03d}R.png')
    pg.get_pixmap(matrix=m, clip=fitz.Rect(0, 0, half, r.height)).save(out / f'p{n:03d}L.png')
print('ok', s, e)
