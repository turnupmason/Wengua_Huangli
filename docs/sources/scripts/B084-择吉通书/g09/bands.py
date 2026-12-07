import pymupdf,sys
from PIL import Image
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf')
out=sys.argv[1]
for p in map(int,sys.argv[2:]):
    pg=d[p-1]; r=pg.rect; ims=[]
    for x0,x1 in [(0.18,0.36),(0.58,0.78)]:
        pix=pg.get_pixmap(matrix=pymupdf.Matrix(3.2,3.2),clip=pymupdf.Rect(r.width*x0,r.height*0.28,r.width*x1,r.height*0.90),colorspace=pymupdf.csGRAY)
        ims.append(Image.frombytes('L',(pix.width,pix.height),pix.samples))
    W=sum(i.width for i in ims)+20; H=max(i.height for i in ims)
    c=Image.new('L',(W,H),255); x=0
    for i in ims: c.paste(i,(x,0)); x+=i.width+20
    c.save(f'{out}/band{p}.png')
