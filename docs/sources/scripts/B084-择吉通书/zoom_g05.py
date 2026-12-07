import pymupdf,sys
# zoom_g05.py page x0 y0 x1 y1 (fractions of page) out [scale]
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
pg=pymupdf.open(p)[int(sys.argv[1])-1]; r=pg.rect
x0,y0,x1,y1=map(float,sys.argv[2:6]); z=float(sys.argv[7]) if len(sys.argv)>7 else 4
clip=pymupdf.Rect(r.x0+r.width*x0,r.y0+r.height*y0,r.x0+r.width*x1,r.y0+r.height*y1)
pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(sys.argv[6])
print(r)
