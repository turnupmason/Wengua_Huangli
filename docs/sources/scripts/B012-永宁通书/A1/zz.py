import os
import sys
from PIL import Image
D=os.environ['B012_WORK'] + '/docx/img/'
# usage: zz.py out dNNN x0 y0 x1 y1 k  [repeat...]
a=sys.argv[1:]
while a:
    out,n,x0,y0,x1,y1,k=a[:7]; a=a[7:]
    im=Image.open(D+n+'.jpeg').convert('RGB'); W,H=im.size
    c=im.crop((int(float(x0)*W),int(float(y0)*H),int(float(x1)*W),int(float(y1)*H)))
    c.resize((int(c.width*float(k)),int(c.height*float(k))),Image.LANCZOS).save(out)
