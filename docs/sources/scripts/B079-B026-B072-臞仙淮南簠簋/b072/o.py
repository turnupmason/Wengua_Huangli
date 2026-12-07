import sys; sys.path.append("C:/Users/wtmas/AppData/Roaming/Python/Python312/site-packages")
import pymupdf
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\簠簋内传.pdf")
p=d[0]; print(p.get_images(full=True)[:2])
for i,p in enumerate(d):
    p.get_pixmap(matrix=pymupdf.Matrix(0.25,0.25)).save(f"o{i+1:02d}.png")
