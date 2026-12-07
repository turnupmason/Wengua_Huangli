"""pg.py KEY PAGE -> png/KEY_pNNNN_h.png full page at 2.6 (trim margins)"""
import sys, os
import pymupdf as fitz
from render import D, FILES
key, page = sys.argv[1], int(sys.argv[2])
doc = fitz.open(os.path.join(D, FILES[key])); p = doc[page-1]; r = p.rect
clip = fitz.Rect(r.x0, r.y0 + r.height*0.06, r.x1, r.y0 + r.height*0.93)
fn = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png", f"{key}_p{page:04d}_h.png")
p.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), clip=clip, colorspace=fitz.csGRAY).save(fn); print(fn)
