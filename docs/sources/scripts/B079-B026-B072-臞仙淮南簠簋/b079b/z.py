import pymupdf,sys
from PIL import Image, ImageOps
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞2.pdf")
n=int(sys.argv[1]); x0,y0,x1,y1=[float(v) for v in sys.argv[2].split(',')]; z=float(sys.argv[3]); out=sys.argv[4]
p=d[n-1]
pix=p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,y0,x1,y1))
im=Image.frombytes("RGB",(pix.width,pix.height),pix.samples).convert("L")
ImageOps.autocontrast(im,cutoff=1).save(out,quality=85)
