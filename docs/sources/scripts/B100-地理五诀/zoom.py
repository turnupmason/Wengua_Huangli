"""放大裁图：python -X utf8 -P -E zoom.py <pdf> <页号1起> <x0> <y0> <x1> <y1> <倍数> <out.png>
x/y 为页面比例 0–1。用于小注、图内小字。"""
import sys, pymupdf
pdf, n, x0, y0, x1, y1, z, out = sys.argv[1:]
p = pymupdf.open(pdf)[int(n) - 1]; r = p.rect
clip = pymupdf.Rect(r.width * float(x0), r.height * float(y0), r.width * float(x1), r.height * float(y1))
p.get_pixmap(matrix=pymupdf.Matrix(float(z), float(z)), clip=clip).save(out)
