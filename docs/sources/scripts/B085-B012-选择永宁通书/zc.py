import sys
from PIL import Image
# usage: zc.py page x0 y0 x1 y1 (fractions 0-1) out
p=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6])
im=Image.open(f'b012hi/p{p:03d}.png'); w,h=im.size
im=im.crop((int(x0*w),int(y0*h),int(x1*w),int(y1*h)))
im.save(sys.argv[6])
