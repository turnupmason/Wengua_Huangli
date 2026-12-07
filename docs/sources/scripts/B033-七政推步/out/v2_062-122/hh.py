import sys
from PIL import Image
for p in range(int(sys.argv[1]),int(sys.argv[2])+1):
    hi=Image.open(f'../../img_hi/v2_p{p:03d}.png').convert('L'); W,H=hi.size
    for n,(a,b) in {'a':(0.05,0.55),'b':(0.48,0.97)}.items():
        c=hi.crop((int(W*0.06),int(H*a),int(W*0.94),int(H*b)))
        c=c.resize((1500,int(c.size[1]*1500/c.size[0])),Image.LANCZOS); c.save(f'crop/h{p:03d}_{n}.png')
