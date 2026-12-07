# cc.py page half x0 y0 x1 y1 : crop from crop/h{page}_{half}.png (1500-wide coords), upscale to fit 1400
import sys
from PIL import Image
p,h=int(sys.argv[1]),sys.argv[2]; x0,y0,x1,y1=map(int,sys.argv[3:7])
im=Image.open(f'crop/h{p:03d}_{h}.png').crop((x0,y0,x1,y1)); s=min(1400/im.size[0],1400/im.size[1],4)
im.resize((int(im.size[0]*s),int(im.size[1]*s)),Image.LANCZOS).save('t.png')
