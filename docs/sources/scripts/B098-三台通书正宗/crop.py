import sys, fitz
from PIL import Image, ImageOps
# crop.py pdf page x0 y0 x1 y1 (fractions) zoom out [autocontrast]
pdf,pg,x0,y0,x1,y1,z,out=sys.argv[1],int(sys.argv[2]),*map(float,sys.argv[3:8]),sys.argv[8]
d=fitz.open(pdf); p=d[pg-1]; r=p.rect
clip=fitz.Rect(r.x0+r.width*x0,r.y0+r.height*y0,r.x0+r.width*x1,r.y0+r.height*y1)
pm=p.get_pixmap(matrix=fitz.Matrix(z,z),clip=clip); pm.save(out)
if len(sys.argv)>9:
    im=Image.open(out).convert('L'); im=ImageOps.autocontrast(im,cutoff=2); im.save(out)
