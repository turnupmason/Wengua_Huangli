import pymupdf,sys
# usage: hz.py outpng page  -> year header text block at zoom 4
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'); P=d[int(sys.argv[2])-1]; W,H=P.rect.width,P.rect.height
y0=float(sys.argv[3]) if len(sys.argv)>3 else 0.25; y1=float(sys.argv[4]) if len(sys.argv)>4 else 0.60
P.get_pixmap(matrix=pymupdf.Matrix(3,3),clip=pymupdf.Rect(W*0.25,H*y0,W*0.75,H*y1),colorspace=pymupdf.csGRAY).save(sys.argv[1])
