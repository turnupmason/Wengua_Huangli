"""B095 指定页渲染（S3／S4 抽格对图、补录小表用）。

用法：python -X utf8 -P -E render_pages.py <PDF> <输出目录> 页 [页 …]   （页为 PDF 页号，可写 18-19）
每页出上下两半放大图 pNNNa.png（上 55%）、pNNNb.png（下 55%），2.6 倍灰度。图含原书图像，放草稿区，不进 Git。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import pathlib, sys
import pymupdf as fitz

doc = fitz.open(sys.argv[1])
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
pages = []
for a in sys.argv[3:]:
    x, _, y = a.partition('-')
    pages += range(int(x), int(y or x) + 1)
for n in pages:
    pg = doc[n - 1]; r = pg.rect
    for tag, clip in (('a', fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.55)), ('b', fitz.Rect(r.x0, r.y0 + r.height * 0.45, r.x1, r.y1))):
        pg.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), clip=clip, colorspace=fitz.csGRAY).save(out / f'p{n:03d}{tag}.png')
print('渲染', len(pages), '页 ->', out)
