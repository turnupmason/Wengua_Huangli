# 把若干 PDF 页拼成一张小图（逐页过目用）
import sys, pymupdf
src, out, pages, z = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")], float(sys.argv[4])
d = pymupdf.open(src); pix = [d[p-1].get_pixmap(matrix=pymupdf.Matrix(z, z)) for p in pages]
w = sum(p.width for p in pix); h = max(p.height for p in pix)
sheet = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, w, h), False); sheet.clear_with(255)
x = 0
for p in reversed(pix):  # 右边放前一页
    p2 = pymupdf.Pixmap(pymupdf.csRGB, p) if p.n != 3 else p
    p2.set_origin(x, 0); sheet.copy(p2, p2.irect); x += p.width
sheet.save(out); print(out)
