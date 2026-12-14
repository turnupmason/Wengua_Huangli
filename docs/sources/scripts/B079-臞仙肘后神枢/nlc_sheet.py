"""NLC 本（国图《臞仙肘後神樞》第2冊，NLC892-411999010186-120519）缩略拼图，用来定每页内容。
python -X utf8 -P -E nlc_sheet.py <pdf> <页起> <页止> <每行张数> <倍数> <输出png>"""
import sys, fitz
src, a, b, n, z, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
d = fitz.open(src); pms = [d[p - 1].get_pixmap(matrix=fitz.Matrix(z, z)) for p in range(a, b + 1)]
w, h = max(p.width for p in pms), max(p.height for p in pms) + 24
rows = (len(pms) + n - 1) // n
doc = fitz.open(); pg = doc.new_page(width=w * n, height=h * rows)
for i, pm in enumerate(pms):
    x, y = (i % n) * w, (i // n) * h
    pg.insert_image(fitz.Rect(x, y + 24, x + pm.width, y + 24 + pm.height), pixmap=pm)
    pg.insert_text((x + 4, y + 18), str(a + i), fontsize=18, color=(1, 0, 0))
pg.get_pixmap().save(out); print('ok')
