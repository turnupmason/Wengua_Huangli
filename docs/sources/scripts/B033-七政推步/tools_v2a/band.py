import sys
from PIL import Image
pg, y0, y1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
im = Image.open(f'img_hi/v2_p{int(pg):03d}.png'); W, H = im.size
c = im.crop((int(W*0.12), int(H*y0/1024), int(W*0.88), int(H*y1/1024)))
c = c.resize((1500, int(c.height*1500/c.width))); c.save(out)
