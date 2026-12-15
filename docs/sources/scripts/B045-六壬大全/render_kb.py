# B045 对勘刻本《大六壬大全》十三卷 第1冊（NLC892 扫描 PDF）渲染脚本。
# 用法：python -X utf8 -P -E render_kb.py <PDF> <输出目录> [zoom=2] [页码范围如 1-49] [--halves]
# 输出 p{NN}.png（PDF 页 1 起）；--halves 另出右半 p{NN}R.png、左半 p{NN}L.png（线装书一页两叶：右叶在前）。
import sys, os
import pymupdf as fitz
pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
rng = sys.argv[4] if len(sys.argv) > 4 else None
halves = '--halves' in sys.argv
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
a, b = (1, d.page_count)
if rng and '-' in rng:
    a, b = map(int, rng.split('-'))
for i in range(a, b + 1):
    p = d[i - 1]
    m = fitz.Matrix(zoom, zoom)
    p.get_pixmap(matrix=m).save(f'{out}/p{i:02d}.png')
    if halves:
        r = p.rect; mid = (r.x0 + r.x1) / 2
        p.get_pixmap(matrix=m, clip=fitz.Rect(mid, r.y0, r.x1, r.y1)).save(f'{out}/p{i:02d}R.png')
        p.get_pixmap(matrix=m, clip=fitz.Rect(r.x0, r.y0, mid, r.y1)).save(f'{out}/p{i:02d}L.png')
print('pages', d.page_count, 'rendered', a, '-', b)
