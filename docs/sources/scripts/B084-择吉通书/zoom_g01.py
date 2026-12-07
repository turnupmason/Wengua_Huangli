import pymupdf,sys
# usage: zoom_g01.py page side(L/R) y0px y1px [zoom] ; y in half-image px (2.6x)
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
pg=int(sys.argv[1]); side=sys.argv[2]; y0=float(sys.argv[3])/2.6; y1=float(sys.argv[4])/2.6
z=float(sys.argv[5]) if len(sys.argv)>5 else 4
x0f,x1f={'L':(0,0.5),'R':(0.44,1.0),'F':(0.08,0.92)}[side]
d=pymupdf.open(p); r=d[pg-1].rect
clip=pymupdf.Rect(r.x0+r.width*x0f,y0,r.x0+r.width*x1f,y1)
d[pg-1].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(sys.argv[6] if len(sys.argv)>6 else r'C:\Users\wtmas\AppData\Local\Temp\claude\72d59d3ba3714ff8\fb095ebc-0b73-4ba3-8dfa-631fefb32317\scratchpad\pages_g01\z.png')
