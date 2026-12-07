import sys
from PIL import Image
# usage: crop.py NNN [parts]  -> hi/pNNN_a.png ... (horizontal bands, overlap)
n=sys.argv[1]; parts=int(sys.argv[2]) if len(sys.argv)>2 else 2
im=Image.open(f'hi/p{n}.png')
w,h=im.size
x0,x1=int(w*0.06),int(w*0.97); y0,y1=int(h*0.06),int(h*0.96)
H=(y1-y0)/parts; ov=int(h*0.02)
for k in range(parts):
    a=max(y0,int(y0+k*H-ov)); b=min(y1,int(y0+(k+1)*H+ov))
    c=im.crop((x0,a,x1,b))
    s=1560/c.size[0]
    c=c.resize((1560,int(c.size[1]*s)),Image.LANCZOS)
    c.save(f'hi/p{n}_{"abcd"[k]}.png')
