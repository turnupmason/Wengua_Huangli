import sys
from PIL import Image
root="C:/Users/wtmas/AppData/Local/Temp/claude/23cce50e7300596f/55dd597d-0307-489a-884c-d2733882d7a6/scratchpad/"
crops=[]
for it in sys.argv[3:]:
    p,a,b,c,d=it.split(':'); im=Image.open(root+f"img_hi/v3_p{int(p):03d}.png"); W,H=im.size
    crops.append(im.crop((int(float(a)*W),int(float(c)*H),int(float(b)*W),int(float(d)*H))))
s=float(sys.argv[2]); crops=[c.resize((int(c.width*s),int(c.height*s))) for c in crops]
o=Image.new('RGB',(sum(c.width for c in crops)+15*len(crops),max(c.height for c in crops)),'white');x=0
for c in crops:o.paste(c,(x,0));x+=c.width+15
o.save(root+"out/v3_001-073/crops/"+sys.argv[1]+".png");print(o.size)
