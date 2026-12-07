import sys
from PIL import Image
p,x0,y0,x1,y1=sys.argv[1:6]
s=float(sys.argv[6]) if len(sys.argv)>6 else 2
im=Image.open(f'b085/p{int(p):03d}.png').crop((int(x0),int(y0),int(x1),int(y1)))
im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
im.save(f'crops/c{p}_{x0}_{y0}.png')
