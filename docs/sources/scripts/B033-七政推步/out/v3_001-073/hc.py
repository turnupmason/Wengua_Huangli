import sys
from PIL import Image
root="C:/Users/wtmas/AppData/Local/Temp/claude/23cce50e7300596f/55dd597d-0307-489a-884c-d2733882d7a6/scratchpad/"
p=int(sys.argv[1]); x0,y0,x1,y1=map(int,sys.argv[2:6]); s=float(sys.argv[6]) if len(sys.argv)>6 else 1
im=Image.open(root+f"img_hi/v3_p{p:03d}.png"); f=im.width/760
c=im.crop((int(x0*f),int(y0*f),int(x1*f),int(y1*f)))
if s!=1: c=c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS)
out=root+f"out/v3_001-073/crops/h{p:03d}_{x0}_{y0}.png"; c.save(out); print(out, c.size)
