import sys
from PIL import Image
p,x0,y0,x1,y1=sys.argv[1:6]; s=int(sys.argv[6]) if len(sys.argv)>6 else 4
im=Image.open(f'img/v1_p{p}.png').convert('L')
c=im.crop((int(x0),int(y0),int(x1),int(y1))); c=c.resize((c.width*s,c.height*s),Image.LANCZOS); c.save('out/v1_111-165/crops/z.png')
