from PIL import Image
import sys
for n in range(18,48):
    im=Image.open(f"p{n:02d}.png"); W,H=im.size
    im.resize((W//3,H//3)).save(f"s{n:02d}.png")
    m=W//2
    # right leaf strips: rr (rightmost), rl; left leaf: lr, ll
    q=W//4
    for name,(a,b) in {"Ra":(m+q-40,W),"Rb":(m-20,m+q+40),"La":(q-40,m+20),"Lb":(0,q+40)}.items():
        im.crop((a,0,b,H)).save(f"p{n:02d}{name}.png")
