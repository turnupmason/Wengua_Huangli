"""S1：核文件（字节数、sha256、页数）并把每页外缘页码（书页码印在左右边缘椭圆内）裁出拼图，供逐页看图核「书页 = PDF − 11」。
用法：python -X utf8 -P -E s1_folio.py <中华择吉.pdf> <输出目录>
输出：folio_001-032.png …（每图 32 页，每页左右两条边缘，上标 PDF 页号）。看图结果记在 books/B081.md 第一节。
"""
import hashlib, os, sys
import pymupdf

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
data = open(src, 'rb').read()
print('bytes', len(data), 'sha256', hashlib.sha256(data).hexdigest())
d = pymupdf.open(src)
print('pages', d.page_count)
PER, COLS = 32, 16
CW, CH = 60, 200  # 每条边缘在拼图里的宽高（pt）
for a in range(0, d.page_count, PER):
    b = min(a + PER, d.page_count)
    doc = pymupdf.open()
    pg = doc.new_page(width=COLS * (2 * CW + 6), height=2 * (CH + 16))
    for k, i in enumerate(range(a, b)):
        r = d[i].rect
        x0 = (k % COLS) * (2 * CW + 6)
        y0 = (k // COLS) * (CH + 16)
        pg.insert_text((x0 + 2, y0 + 11), f'{i + 1}', fontsize=10, color=(1, 0, 0))
        for s, clip in enumerate([pymupdf.Rect(0, r.height * .3, r.width * .13, r.height * .72),
                                  pymupdf.Rect(r.width * .87, r.height * .3, r.width, r.height * .72)]):
            pg.show_pdf_page(pymupdf.Rect(x0 + s * CW, y0 + 14, x0 + (s + 1) * CW, y0 + 14 + CH), d, i, clip=clip)
    pg.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6)).save(f'{out}/folio_{a + 1:03d}-{b:03d}.png')
