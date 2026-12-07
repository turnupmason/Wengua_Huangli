import pymupdf,sys,os
# usage: zp_g07.py page side x0 y0 x1 y1 out [zoom] ; coords in pixels of the 2.6x half image (side L or R)
p=next(x for x in [r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf',r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'] if os.path.exists(x))
pg=pymupdf.open(p)[int(sys.argv[1])-1]; r=pg.rect
off=0 if sys.argv[2]=='L' else r.width*0.44
x0,y0,x1,y1=[float(v)/2.6 for v in sys.argv[3:7]]; z=float(sys.argv[8]) if len(sys.argv)>8 else 6
pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(off+x0,y0,off+x1,y1),colorspace=pymupdf.csGRAY).save(sys.argv[7])
