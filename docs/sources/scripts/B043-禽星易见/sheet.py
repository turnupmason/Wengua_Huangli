# 缩略总览图：python3 -X utf8 -P -E sheet.py <起页> <止页>，输出 $B043_OUT/sheet_a_b.png（页号红字）
import sys, pymupdf
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -P 不加脚本目录
from _paths import PDF, OUT
d = pymupdf.open(PDF)
a, b = int(sys.argv[1]), int(sys.argv[2])
n = b - a + 1; W, H = 130, 235
out = pymupdf.open(); pg = out.new_page(width=W * min(n, 10), height=(H + 12) * ((n + 9) // 10))
for k, i in enumerate(range(a - 1, b)):
    r = pymupdf.Rect((k % 10) * W, (k // 10) * (H + 12) + 12, (k % 10 + 1) * W, (k // 10 + 1) * (H + 12))
    pg.show_pdf_page(r, d, i)
    pg.insert_text(((k % 10) * W + 3, (k // 10) * (H + 12) + 10), str(i + 1), fontsize=10, color=(1, 0, 0))
OUT.mkdir(parents=True, exist_ok=True)
pg.get_pixmap(matrix=pymupdf.Matrix(1.2, 1.2)).save(OUT / f'sheet_{a}_{b}.png')
