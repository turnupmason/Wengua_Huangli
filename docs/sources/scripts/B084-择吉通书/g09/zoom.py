import pymupdf,sys,os
# usage: zoom.py page x0 y0 x1 y1 out [zoom]  (fractions of page)
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf')
pg=d[int(sys.argv[1])-1]; r=pg.rect
x0,y0,x1,y1=map(float,sys.argv[2:6]); z=float(sys.argv[7]) if len(sys.argv)>7 else 4
if os.path.exists(sys.argv[6]): os.remove(sys.argv[6])
pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1),colorspace=pymupdf.csGRAY).save(sys.argv[6])
