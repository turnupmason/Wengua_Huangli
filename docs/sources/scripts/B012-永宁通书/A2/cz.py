import sys
from PIL import Image
f,out=sys.argv[1],sys.argv[2]; x0,y0,x1,y1=map(float,sys.argv[3:7]); k=float(sys.argv[7]) if len(sys.argv)>7 else 2
im=Image.open(f).convert('RGB'); W,H=im.size
c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H))); c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS).save(out)
