import pymupdf,sys
from PIL import Image, ImageOps
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞2.pdf")
z=float(sys.argv[1]); pages=[int(x) for x in sys.argv[2].split(',')]
strips=int(sys.argv[3]) if len(sys.argv)>3 else 1
for n in pages:
    p=d[n-1]; W,H=p.rect.width,p.rect.height
    for side,(x0,x1) in (("R",(W/2,W)),("L",(0,W/2))):
        pix=p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,25,x1,H-10))
        im=Image.frombytes("RGB",(pix.width,pix.height),pix.samples).convert("L")
        im=ImageOps.autocontrast(im,cutoff=1)
        if strips==1: im.save(f"p{n:02d}{side}.jpg",quality=80)
        else:
            w=im.width
            im.crop((w//2-20,0,w,im.height)).save(f"p{n:02d}{side}a.jpg",quality=80)
            im.crop((0,0,w//2+20,im.height)).save(f"p{n:02d}{side}b.jpg",quality=80)
