import sys
from PIL import Image
n=int(sys.argv[1]); x0,y0,x1,y1=map(int,sys.argv[2:6]); out=sys.argv[6]
im=Image.open(f'fp/p{n:03d}.png').crop((x0,y0,x1,y1)); im=im.resize((im.width*3,im.height*3),Image.LANCZOS); im.save(out)
