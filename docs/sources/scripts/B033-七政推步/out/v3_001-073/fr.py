import sys
from PIL import Image
import os; root=os.environ.get("B033_SCRATCH", "./")  # 草稿区根目录（含 img/、out/），原 Windows 临时目录已改为参数
crops=[]
for it in sys.argv[3:]:
    p,a,b,c,d=it.split(':'); im=Image.open(root+f"img_hi/v3_p{int(p):03d}.png"); W,H=im.size
    crops.append(im.crop((int(float(a)*W),int(float(c)*H),int(float(b)*W),int(float(d)*H))))
s=float(sys.argv[2]); crops=[c.resize((int(c.width*s),int(c.height*s))) for c in crops]
o=Image.new('RGB',(sum(c.width for c in crops)+15*len(crops),max(c.height for c in crops)),'white');x=0
for c in crops:o.paste(c,(x,0));x+=c.width+15
o.save(root+"out/v3_001-073/crops/"+sys.argv[1]+".png");print(o.size)
