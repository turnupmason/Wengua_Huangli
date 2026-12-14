import os
import sys
from PIL import Image
D=os.environ['B012_WORK'] + '/docx/img/'
for n in range(13,46):
    im=Image.open(D+'d%03d.jpeg'%n).convert('RGB'); W,H=im.size
    for side,(a,b) in (('L',(0,0.5)),('R',(0.5,1))):
        p=2*(n-13)+(0 if side=='L' else 1)
        c=im.crop((int(a*W),0,int(b*W),H)); c=c.resize((c.width*2,c.height*2),Image.LANCZOS)
        c.save('p%03d.png'%p)
