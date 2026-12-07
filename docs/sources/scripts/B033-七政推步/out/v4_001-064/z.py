import sys
from PIL import Image
# z.py NNN x0 y0 x1 y1 (fractions) out
n=sys.argv[1]; f=[float(v) for v in sys.argv[2:6]]
im=Image.open(f'hi/p{n}.png'); w,h=im.size
c=im.crop((int(f[0]*w),int(f[1]*h),int(f[2]*w),int(f[3]*h)))
s=min(1560/c.size[0],1560/c.size[1])
c.resize((int(c.size[0]*s),int(c.size[1]*s)),Image.LANCZOS).save(sys.argv[6])
