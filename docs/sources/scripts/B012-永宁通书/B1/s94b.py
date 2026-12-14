from PIL import Image, ImageFilter, ImageOps
im=Image.open('docx/img/d094.jpeg').convert('L')
W,H=im.size
def crop(name,x0,y0,x1,y1,k=10):
    c=im.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
    c=c.resize((int(c.width*k),int(c.height*k)),Image.BICUBIC)
    c=c.filter(ImageFilter.UnsharpMask(radius=4,percent=200,threshold=2))
    c=ImageOps.autocontrast(c,cutoff=2)
    c.save(f'B1/{name}.png')
# left page text lines: split each paragraph region in halves horizontally
regs={'a':(0.03,0.17,0.5,0.25),'b':(0.03,0.24,0.5,0.34),'c':(0.03,0.40,0.5,0.50),'d':(0.03,0.50,0.5,0.59),'e':(0.03,0.58,0.5,0.66),'f':(0.03,0.66,0.5,0.76)}
for k,(x0,y0,x1,y1) in regs.items():
    crop('u94L'+k+'1',x0,y0,(x0+x1)/2+0.01,y1); crop('u94L'+k+'2',(x0+x1)/2-0.01,y0,x1,y1)
