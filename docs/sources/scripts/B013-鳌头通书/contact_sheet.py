"""把 PDF 若干页缩印成一张总图（看刻本各页内容、找对应页用）。用法：contact_sheet.py <pdf> <out.png> <起页0> <止页0含> [列=7] [倍=0.5]"""
import sys, pymupdf
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 7
z = float(sys.argv[6]) if len(sys.argv) > 6 else 0.5
src = pymupdf.open(pdf)
W, H = src[a].rect.width, src[a].rect.height
n = b - a + 1; rows = (n + cols - 1) // cols
doc = pymupdf.open(); pg = doc.new_page(width=cols * W, height=rows * (H + 20))
for k, i in enumerate(range(a, b + 1)):
    r, c = divmod(k, cols)
    pg.insert_text((c * W + 6, r * (H + 20) + 15), f'p{i}', fontsize=16)
    pg.show_pdf_page(pymupdf.Rect(c * W, r * (H + 20) + 20, (c + 1) * W, (r + 1) * (H + 20)), src, i)
pg.get_pixmap(matrix=pymupdf.Matrix(z, z), colorspace=pymupdf.csGRAY).save(out)
