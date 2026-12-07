import sys
from PIL import Image
S="C:/Users/wtmas/AppData/Local/Temp/claude/88680e9910363d3c/ae276054-b00f-484d-aeeb-eef97cb1d79e/scratchpad"
n,x0,y0,x1,y1=map(int,sys.argv[1:6]); sc=float(sys.argv[6]) if len(sys.argv)>6 else 2
im=Image.open(f"{S}/tools/L{n}.png").convert("RGB").crop((x0,y0,x1,y1))
im=im.resize((int(im.width*sc),int(im.height*sc)),Image.LANCZOS)
im.save(f"{S}/tools/z.png")
