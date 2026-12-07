import sys
from PIL import Image
# usage: crop.py page x0 y0 x1 y1 (fractions of 1400x1901 original) out
p=int(sys.argv[1]); fr=[float(v) for v in sys.argv[2:6]]
im=Image.open(f'../b055/p{p:03d}.png')
W,H=im.size
im=im.crop((int(fr[0]*W),int(fr[1]*H),int(fr[2]*W),int(fr[3]*H)))
im.save(sys.argv[6])
print(im.size)
