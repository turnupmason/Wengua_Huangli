import sys
from PIL import Image
# hh.py page fx0 fy0 fx1 fy1 outwidth suffix  (fractions of page)
p,a,b,c,d,w,suf=sys.argv[1:8]
im=Image.open(f'img_hi/v4_p{int(p):03d}.png'); W,H=im.size
r=im.crop((int(float(a)*W),int(float(b)*H),int(float(c)*W),int(float(d)*H)))
w=int(w); r=r.resize((w,int(r.height*w/r.width)),Image.LANCZOS)
r.save(f'out/v4_065-128/crops/p{int(p):03d}_{suf}.png')
