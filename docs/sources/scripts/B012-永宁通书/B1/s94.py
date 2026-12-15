from PIL import Image, ImageFilter
im=Image.open('docx/img/d094.jpeg').convert('L'); W,H=im.size
k=8
for side,(x0,x1) in (('L',(0.0,0.5)),('R',(0.5,1.0))):
    for i in range(6):
        y0=0.04+0.155*i; y1=min(1,y0+0.17)
        c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
        c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS)
        c.save(f'B1/t094{side}{i}.png')
