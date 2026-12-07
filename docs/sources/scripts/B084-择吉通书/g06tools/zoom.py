import pymupdf,sys
# usage: zoom.py page side x0 y0 x1 y1 out  (coords in pixels of the 2.6x half image)
import os
p=next(x for x in (r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf',r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf') if os.path.exists(x))
pg=int(sys.argv[1]); side=sys.argv[2]; x0,y0,x1,y1=map(float,sys.argv[3:7]); out=sys.argv[7]
d=pymupdf.open(p); P=d[pg-1]; r=P.rect
off=0 if side=='L' else r.width*0.44
clip=pymupdf.Rect(r.x0+off+x0/2.6,r.y0+y0/2.6,r.x0+off+x1/2.6,r.y0+y1/2.6)
P.get_pixmap(matrix=pymupdf.Matrix(6,6),clip=clip,colorspace=pymupdf.csGRAY).save(out)
