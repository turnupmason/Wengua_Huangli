import sys
from PIL import Image
p=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 3
im=Image.open(f'../../img_hi/v1_p{p}.png').convert('L'); k=im.size[0]/760
top,bot,left,right=85,950,80,680
step=(bot-top)/n
for i in range(n):
    c=im.crop((int(left*k),int((top+i*step-10)*k),int(right*k),int((top+(i+1)*step+10)*k)))
    c.save(f'crops/p{p}_{i}.png')
