import os
from PIL import Image
src=os.environ['B012_WORK'] + '/docx/img/'
out=os.environ['B012_WORK'] + '/C/'
for n in range(116,146):
    im=Image.open(f'{src}d{n:03d}.jpeg').convert('RGB'); W,H=im.size
    parts={'a':(0,0,1,0.5),'b':(0,0.5,1,1)} if n==145 else {'L':(0,0,0.5,1),'R':(0.5,0,1,1)}
    for k,(x0,y0,x1,y1) in parts.items():
        c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
        c.resize((c.width*2,c.height*2),Image.LANCZOS).save(f'{out}d{n:03d}{k}.png')
