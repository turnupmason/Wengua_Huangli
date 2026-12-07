import sys
from PIL import Image
pg=int(sys.argv[1]); x0f=float(sys.argv[2]) if len(sys.argv)>2 else 0.12
im=Image.open(f'img_hi/v2_p{pg:03d}.png'); W,H=im.size
for i,(a,b) in enumerate([(185,435),(425,675),(665,920)]):
    c=im.crop((int(W*x0f),int(H*a/1024),int(W*0.88),int(H*b/1024)))
    c=c.resize((int(c.width*0.8),int(c.height*0.8)))
    c.save(f'out/v2_001-061/crops/g{pg}_{i}.png')
