import pymupdf,sys
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞2.pdf")
print(len(d), d[0].rect)
for i,p in enumerate(d):
    p.get_pixmap(matrix=pymupdf.Matrix(0.5,0.5)).save(f"s{i+1:02d}.png")
