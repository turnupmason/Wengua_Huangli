import pymupdf,sys,os
# usage: zz.py outpng page side part x0 y0 x1 y1 [zoom]  (coords in pixels of the z.py crop image at zoom 4)
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
o,pg,side,part=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4]
x0,y0,x1,y1=map(float,sys.argv[5:9]); z=float(sys.argv[9]) if len(sys.argv)>9 else 9
d=pymupdf.open(p); P=d[pg-1]; W,H=P.rect.width,P.rect.height
xs={'L':0.07,'R':0.47}[side]; ys={'h':0.09,'t1':0.295,'t2':0.575}[part]
bx,by=W*xs,H*ys
P.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(bx+x0/4,by+y0/4,bx+x1/4,by+y1/4),colorspace=pymupdf.csGRAY).save(o)
