# pair: python pair.py a b [scale] -> side-by-side thumbnails of xia pages a..b
import sys
from PIL import Image
a,b=int(sys.argv[1]),int(sys.argv[2]); s=float(sys.argv[3]) if len(sys.argv)>3 else 0.6
ims=[Image.open(f'p2/xia/p{n:03d}.png') for n in range(a,b+1)]
ims=[i.resize((int(i.width*s),int(i.height*s))) for i in ims]
W=sum(i.width for i in ims); H=max(i.height for i in ims)
o=Image.new('RGB',(W,H),'white'); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width
f=f'zoom/pair/x{a:03d}_{b:03d}.png'; o.save(f); print(f)
