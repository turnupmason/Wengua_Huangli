import pymupdf,sys
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞3.pdf")
print(len(d))
for i in range(17,47):
    p=d[i]
    pix=p.get_pixmap(matrix=pymupdf.Matrix(3,3))
    pix.save(f"p{i+1:02d}.png")
    print(i+1,p.rect,pix.width,pix.height)
