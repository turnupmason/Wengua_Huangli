import sys
from PIL import Image
root="C:/Users/wtmas/AppData/Local/Temp/claude/23cce50e7300596f/55dd597d-0307-489a-884c-d2733882d7a6/scratchpad/"
p=int(sys.argv[1]); x0,y0,x1,y1=map(int,sys.argv[2:6]); s=float(sys.argv[6]) if len(sys.argv)>6 else 2
im=Image.open(root+f"img/v3_p{p:03d}.png").crop((x0,y0,x1,y1))
im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
out=root+f"out/v3_001-073/crops/p{p:03d}_{x0}_{y0}.png"; im.save(out); print(out)
