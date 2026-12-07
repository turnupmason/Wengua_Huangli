import sys
from PIL import Image
for n in sys.argv[1:]:
    im=Image.open(f'hi/p{n}.png'); w,h=im.size
    xs={'R':(0.48,0.98),'L':(0.03,0.55)}; ys={'T':(0.05,0.53),'B':(0.48,0.97)}
    for yk,(y0,y1) in ys.items():
        for xk,(x0,x1) in xs.items():
            c=im.crop((int(x0*w),int(y0*h),int(x1*w),int(y1*h)))
            s=1560/max(c.size)
            c.resize((int(c.size[0]*s),int(c.size[1]*s)),Image.LANCZOS).save(f'hi/p{n}{yk}{xk}.png')
