"""B012 石印本 PDF 渲染：python3 -X utf8 -P -E render_pdf.py <永宁通书.pdf> <输出目录> [首页 末页] [倍数=2]
输出 p01.png…（PDF 页序，1 起）。"""
import sys, os
import pymupdf as fitz
src, out = sys.argv[1], sys.argv[2]
doc = fitz.open(src)
a = int(sys.argv[3]) if len(sys.argv) > 3 else 1
b = int(sys.argv[4]) if len(sys.argv) > 4 else doc.page_count
z = float(sys.argv[5]) if len(sys.argv) > 5 else 2
os.makedirs(out, exist_ok=True)
for i in range(a - 1, b):
    doc[i].get_pixmap(matrix=fitz.Matrix(z, z)).save(os.path.join(out, f'p{i + 1:02d}.png'))
print(doc.page_count, 'pages;', b - a + 1, 'rendered')
