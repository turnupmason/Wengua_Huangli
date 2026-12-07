import sys
from PIL import Image
# usage: croph.py page x0 y0 x1 y1 outscale suffix   (coords in LOW-RES 762x1030 frame)
p,x0,y0,x1,y1,s,suf=sys.argv[1:8]
im=Image.open(f'img_hi/v4_p{int(p):03d}.png')
lo=Image.open(f'img/v4_p{int(p):03d}.png').size
f=im.size[0]/lo[0]
c=im.crop(tuple(int(int(v)*f) for v in (x0,y0,x1,y1)))
s=float(s)
c=c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS)
c.save(f'out/v4_065-128/crops/p{int(p):03d}_{suf}.png')
