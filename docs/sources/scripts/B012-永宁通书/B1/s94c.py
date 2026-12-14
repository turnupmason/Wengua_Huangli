from PIL import Image
im=Image.open('docx/img/d094.jpeg').convert('L')
W,H=im.size
def crop(name,x0,y0,x1,y1,k=9):
    c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
    c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS).save(f'B1/{name}.png')
import sys
side=sys.argv[1]; xs=(0.03,0.5) if side=='L' else (0.52,0.99)
ys=[0.15,0.27,0.39,0.51,0.63,0.75,0.87,0.97]
for i in range(len(ys)-1):
    xm=(xs[0]+xs[1])/2
    crop(f'v94{side}{i}a',xs[0],ys[i],xm+0.01,ys[i+1]+0.01)
    crop(f'v94{side}{i}b',xm-0.01,ys[i],xs[1],ys[i+1]+0.01)
