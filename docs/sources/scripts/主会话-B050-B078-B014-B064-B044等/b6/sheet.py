"""sheet.py <key> <first> <last> <cols> <rows> <cellw> -> png/<key>_sheet_<first>.png  contact sheets of pages"""
import sys, os
import pymupdf as fitz
from PIL import Image, ImageDraw
from render import D, FILES
key, first, last, cols, rows, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
doc = fitz.open(os.path.join(D, FILES[key]))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png")
per = cols * rows
p = first
while p <= last:
    cells = []
    for q in range(p, min(p + per, last + 1)):
        pg = doc[q - 1]
        z = cw / pg.rect.width
        pix = pg.get_pixmap(matrix=fitz.Matrix(z, z), colorspace=fitz.csGRAY)
        im = Image.frombytes("L", (pix.width, pix.height), pix.samples)
        d = ImageDraw.Draw(im); d.rectangle([0, 0, 60, 22], fill=255); d.text((3, 3), f"p{q}", fill=0)
        cells.append(im)
    ch = max(c.height for c in cells)
    sheet = Image.new("L", (cols * cw, rows * ch), 255)
    for i, c in enumerate(cells):
        sheet.paste(c, ((i % cols) * cw, (i // cols) * ch))
    fn = os.path.join(out, f"{key}_sheet_{p:04d}.png"); sheet.save(fn); print(fn, sheet.size)
    p += per
