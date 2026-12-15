import sys
from PIL import Image
for n in range(77,97):
    im=Image.open(f'docx/img/d{n:03d}.jpeg').convert('RGB'); W,H=im.size
    k=6 if n==94 else 2.4
    for side,(x0,x1) in (('L',(0,0.52)),('R',(0.48,1))):
        for part,(y0,y1) in (('a',(0,0.55)),('b',(0.45,1))):
            c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
            c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS).save(f'B1/d{n:03d}{side}{part}.png')
