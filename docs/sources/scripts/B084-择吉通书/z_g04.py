import pymupdf,sys
# usage: z_g04.py out.png page x0 y0 x1 y1 [zoom]  (coords in full-page 2.6x pixels)
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf')
o,pg=sys.argv[1],int(sys.argv[2]); x0,y0,x1,y1=[float(v)/2.6 for v in sys.argv[3:7]]; z=float(sys.argv[7]) if len(sys.argv)>7 else 7
d[pg-1].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,y0,x1,y1),colorspace=pymupdf.csGRAY).save(o)
