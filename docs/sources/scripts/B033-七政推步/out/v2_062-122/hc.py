# hc.py page half x0 y0 x1 y1 [scale]: coords in crop/h{p}_{half}.png space -> crop hi-res native
import sys
from PIL import Image
p,h=int(sys.argv[1]),sys.argv[2]; x0,y0,x1,y1=map(float,sys.argv[3:7]); sc=float(sys.argv[7]) if len(sys.argv)>7 else 1.3
hi=Image.open(f'../../img_hi/v2_p{p:03d}.png').convert('L'); W,H=hi.size
k=1500/(W*0.88); oy=H*(0.05 if h=='a' else 0.48); ox=W*0.06
c=hi.crop((int(ox+x0/k),int(oy+y0/k),int(ox+x1/k),int(oy+y1/k)))
c=c.resize((int(c.size[0]*sc),int(c.size[1]*sc)),Image.LANCZOS)
if max(c.size)>1560: f=1560/max(c.size); c=c.resize((int(c.size[0]*f),int(c.size[1]*f)),Image.LANCZOS)
c.save('t.png'); print(c.size)
