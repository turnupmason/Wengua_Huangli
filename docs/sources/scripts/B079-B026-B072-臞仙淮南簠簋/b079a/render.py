import pymupdf, sys
doc = pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞1.pdf")
print(len(doc), doc[0].rect)
for i, p in enumerate(doc):
    p.get_pixmap(matrix=pymupdf.Matrix(0.5,0.5)).save(f"s{i+1:02d}.png")
    # 3x half-leaf strips: right leaf: upper/lower? Use vertical strips per leaf: split each leaf into two halves left/right
    pix = p.get_pixmap(matrix=pymupdf.Matrix(2.2,2.2))
    pix.save(f"f{i+1:02d}.png")
