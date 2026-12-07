# hz.py page x0 y0 x1 y1 [out]  -- coords in LOW-res (img/) pixel space; crops from img_hi
import sys
from PIL import Image
p=int(sys.argv[1]); x0,y0,x1,y1=map(int,sys.argv[2:6]); out=sys.argv[6] if len(sys.argv)>6 else 't.png'
lo=Image.open(f'../../img/v2_p{p:03d}.png'); hi=Image.open(f'../../img_hi/v2_p{p:03d}.png').convert('L')
s=hi.size[0]/lo.size[0]
c=hi.crop((int(x0*s),int(y0*s),int(x1*s),int(y1*s)))
m=max(c.size); 
if m>1500: c=c.resize((int(c.size[0]*1500/m),int(c.size[1]*1500/m)),Image.LANCZOS)
c.save(out)
