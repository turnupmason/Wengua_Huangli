import sys; sys.path.append("C:/Users/wtmas/AppData/Roaming/Python/Python312/site-packages")
import pymupdf,sys
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\簠簋内传.pdf")
print(len(d))
for i,p in enumerate(d):
    print(i+1,p.rect)
    p.get_pixmap(matrix=pymupdf.Matrix(0.6,0.6)).save(f"s{i+1:02d}.png")
