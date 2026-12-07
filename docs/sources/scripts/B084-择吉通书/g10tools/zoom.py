import pymupdf,sys
# zoom.py out page x0 y0 x1 y1 (fractions of width for x, pt for y) [z]
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf')
o,pg,x0,y0,x1,y1=sys.argv[1],int(sys.argv[2]),*map(float,sys.argv[3:7]); z=float(sys.argv[7]) if len(sys.argv)>7 else 7
p=d[pg-1];W=p.rect.width
p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(W*x0,y0,W*x1,y1),colorspace=pymupdf.csGRAY).save(o)
