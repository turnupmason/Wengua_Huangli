"""crop.py <key> <page> <zoom> <x0> <x1> <y0> <y1>  (fractions of page) -> png/<key>_p####_c.png"""
import sys, os
import pymupdf as fitz
from render import D, FILES
key, page, zoom = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
x0, x1, y0, y1 = map(float, sys.argv[4:8])
doc = fitz.open(os.path.join(D, FILES[key]))
p = doc[page - 1]; r = p.rect
clip = fitz.Rect(r.x0 + r.width * x0, r.y0 + r.height * y0, r.x0 + r.width * x1, r.y0 + r.height * y1)
fn = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png", f"{key}_p{page:04d}_c.png")
p.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, colorspace=fitz.csGRAY).save(fn)
print(fn)
