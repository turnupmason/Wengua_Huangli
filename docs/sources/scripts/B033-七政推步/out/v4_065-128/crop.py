import sys
from PIL import Image
# usage: crop.py page x0 y0 x1 y1 scale suffix
p,x0,y0,x1,y1,s,suf=sys.argv[1:8]
im=Image.open(f'img/v4_p{int(p):03d}.png').crop((int(x0),int(y0),int(x1),int(y1)))
im=im.resize((int(im.width*float(s)),int(im.height*float(s))),Image.LANCZOS)
im.save(f'out/v4_065-128/crops/p{int(p):03d}_{suf}.png')
