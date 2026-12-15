import sys, os
import pymupdf as fitz
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
for n in range(a, b + 1):
    p = d[n - 1]; r = p.rect
    z = p.get_images()[0][2] / r.width
    p.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(0, r.height*0.08, r.width, r.height*0.84)).save(os.path.join(out, f'f{n:03d}.png'))
