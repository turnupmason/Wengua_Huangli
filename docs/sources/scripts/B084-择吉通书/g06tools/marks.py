import sys
from PIL import Image
# second-pass view: right part (时辰..节气) of both halves side by side, upscaled
S=sys.argv[1]; pg=int(sys.argv[2])
a=Image.open(f'{S}/pages_g06/p{pg:03d}_L.png').crop((400,560,720,1800))
b=Image.open(f'{S}/pages_g06/p{pg:03d}_R.png').crop((330,560,806,1800))
out=Image.new('L',(a.size[0]+b.size[0]+20,a.size[1]),255); out.paste(a,(0,0)); out.paste(b,(a.size[0]+20,0))
out.resize((out.size[0]*13//10,out.size[1]*13//10),Image.LANCZOS).save(f'{S}/pages_g06/m{pg:03d}.png')
