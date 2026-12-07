import pymupdf,sys,io
from PIL import Image
# usage: zm_g04.py out.png page "x0,y0,x1,y1;..." [zoom]   coords in 2.6x full-page pixels; stacked vertically
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf')
o,p=sys.argv[1],int(sys.argv[2]); z=float(sys.argv[4]) if len(sys.argv)>4 else 6
ims=[]
for b in sys.argv[3].split(';'):
    x0,y0,x1,y1=[float(v)/2.6 for v in b.split(',')]
    pm=d[p-1].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,y0,x1,y1),colorspace=pymupdf.csGRAY)
    ims.append(Image.open(io.BytesIO(pm.tobytes('png'))))
W=max(i.width for i in ims);H=sum(i.height for i in ims)+10*len(ims)
im=Image.new('L',(W,H),255);y=0
for i in ims: im.paste(i,(0,y)); y+=i.height+10
im.save(o)
