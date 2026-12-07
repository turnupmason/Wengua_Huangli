import pymupdf
from PIL import Image
ims=[Image.open(f"s{i:02d}.png") for i in range(1,37)]
w,h=ims[0].size
for k in range(0,36,6):
    c=Image.new("RGB",(w*3,h*2),"white")
    for j,im in enumerate(ims[k:k+6]):
        c.paste(im,((2-j%3)*w if False else (j%3)*w,(j//3)*h))
    c.save(f"mos{k//6}.png")
print(w,h)
