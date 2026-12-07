import pymupdf,sys
# zoom.py page side(L/R) part(a/b) x0 y0 x1 y1 (pixel coords in the 3.2x crop image) out
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
pg=pymupdf.open(p)[int(sys.argv[1])-1]; W,H=pg.rect.width,pg.rect.height
xo={'L':0.0,'R':0.46}[sys.argv[2]]*W; yo={'a':0.05,'b':0.45}[sys.argv[3]]*H
x0,y0,x1,y1=[float(v)/3.2 for v in sys.argv[4:8]]
pg.get_pixmap(matrix=pymupdf.Matrix(7,7),clip=pymupdf.Rect(xo+x0,yo+y0,xo+x1,yo+y1),colorspace=pymupdf.csGRAY).save(sys.argv[8])
