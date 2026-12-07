import pymupdf,sys
from PIL import Image
f,pg,scale=sys.argv[1],int(sys.argv[2]),float(sys.argv[3])
d=pymupdf.open(f); p=d[pg-1]
pix=p.get_pixmap(matrix=pymupdf.Matrix(scale,scale)); pix.save(f"full_{pg}.png")
im=Image.open(f"full_{pg}.png"); W,H=im.size
# crops: list of fractional boxes x0,y0,x1,y1
for k,box in enumerate(sys.argv[4:]):
    x0,y0,x1,y1=map(float,box.split(','))
    im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H))).save(f"c{pg}_{k}.png")
print(W,H)
