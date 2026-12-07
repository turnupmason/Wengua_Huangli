import pymupdf,sys
# zoom.py page x0 y0 x1 y1 (fractions) out [zoom]
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
d=pymupdf.open(p); i=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); z=float(sys.argv[7]) if len(sys.argv)>7 else 6
r=d[i-1].rect
d[i-1].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1),colorspace=pymupdf.csGRAY).save(sys.argv[6])
