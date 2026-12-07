from PIL import Image
ims=[Image.open(f"s{i:02d}.png") for i in range(1,46)]
w,h=ims[0].size
for g in range(0,45,9):
    sheet=Image.new("RGB",(w*3,h*3),"white")
    for k,im in enumerate(ims[g:g+9]):
        sheet.paste(im,((k%3)*w,(k//3)*h))
    sheet.save(f"grid{g//9+1}.png")
print(w,h)
