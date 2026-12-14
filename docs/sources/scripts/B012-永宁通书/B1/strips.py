import sys
from PIL import Image
n=int(sys.argv[1]); k=float(sys.argv[2]) if len(sys.argv)>2 else 3.8
im=Image.open(f'docx/img/d{n:03d}.jpeg').convert('RGB'); W,H=im.size
for side,(x0,x1) in (('L',(0.0,0.5)),('R',(0.5,1.0))):
    for i in range(5):
        y0=0.06+0.18*i; y1=min(1,y0+0.2)
        c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
        c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS).save(f'B1/s{n:03d}{side}{i}.png')
