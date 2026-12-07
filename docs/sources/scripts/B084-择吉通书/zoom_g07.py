import pymupdf,sys
# usage: zoom_g07.py page x0 y0 x1 y1 out [zoom]  (fractions of page)
p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
pg=pymupdf.open(p)[int(sys.argv[1])-1]; r=pg.rect
f=[float(v) for v in sys.argv[2:6]]; z=float(sys.argv[7]) if len(sys.argv)>7 else 5
clip=pymupdf.Rect(r.width*f[0],r.height*f[1],r.width*f[2],r.height*f[3])
pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(sys.argv[6])
print(r)
