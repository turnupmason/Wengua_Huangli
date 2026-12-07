import sys
from PIL import Image, ImageDraw
root="C:/Users/wtmas/AppData/Local/Temp/claude/23cce50e7300596f/55dd597d-0307-489a-884c-d2733882d7a6/scratchpad/"
# args: out name, then items p:x0:x1:y0:y1
items=sys.argv[2:]; crops=[]
for it in items:
    p,x0,x1,y0,y1=map(int,it.split(':'))
    im=Image.open(root+f"img_hi/v3_p{p:03d}.png"); f=im.width/760
    c=im.crop((int(x0*f),int(y0*f),int(x1*f),int(y1*f))); crops.append(c)
s=0.6
crops=[c.resize((int(c.width*s),int(c.height*s))) for c in crops]
W=sum(c.width for c in crops)+15*len(crops); H=max(c.height for c in crops)
o=Image.new('RGB',(W,H),'white'); x=0
for c in crops: o.paste(c,(x,0)); x+=c.width+15
o.save(root+"out/v3_001-073/crops/"+sys.argv[1]+".png"); print(o.size)
