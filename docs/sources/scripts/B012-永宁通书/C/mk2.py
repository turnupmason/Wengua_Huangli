import os
import sys
from PIL import Image
src=os.environ['B012_WORK'] + '/docx/img/'
out=os.environ['B012_WORK'] + '/C/'
for n in range(int(sys.argv[1]),int(sys.argv[2])+1):
    im=Image.open(f'{src}d{n:03d}.jpeg').convert('RGB'); W,H=im.size
    for side,(a,b) in {'L':(0.0,0.5),'R':(0.5,1.0)}.items():
        for k,(y0,y1,s) in {'T':(0.12,0.58,3.2),'B':(0.55,0.93,4.2)}.items():
            c=im.crop((int(a*W),int(y0*H),int(b*W),int(y1*H)))
            c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS).save(f'{out}w{n:03d}{side}{k}.png')
