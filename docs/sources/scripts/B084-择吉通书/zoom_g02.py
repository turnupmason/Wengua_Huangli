import pymupdf,sys
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
pg=pymupdf.open(p)[int(sys.argv[1])-1]; r=pg.rect
x0,y0,x1,y1=[float(v) for v in sys.argv[2:6]]
pg.get_pixmap(matrix=pymupdf.Matrix(6,6),clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1),colorspace=pymupdf.csGRAY).save(sys.argv[6])
