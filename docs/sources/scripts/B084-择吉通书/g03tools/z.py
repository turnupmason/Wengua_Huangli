import pymupdf,sys,os
# z.py out page side(L/R) y0 y1 [zoom]
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
if not os.path.exists(p): p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
out,pg,side,y0,y1=sys.argv[1],int(sys.argv[2]),sys.argv[3],float(sys.argv[4]),float(sys.argv[5]); z=float(sys.argv[6]) if len(sys.argv)>6 else 4
d=pymupdf.open(p); r=d[pg-1].rect
x0,x1={'L':(0,0.5),'R':(0.44,1.0)}[side]
clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
d[pg-1].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(out)
