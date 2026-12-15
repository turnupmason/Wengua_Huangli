# 用法: render.py <pdf> <outdir> <prefix> <zoom> [first last]（1 起页码）
import pymupdf, sys, os
pdf,out,pre,z=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4])
d=pymupdf.open(pdf)
a=int(sys.argv[5]) if len(sys.argv)>5 else 1
b=int(sys.argv[6]) if len(sys.argv)>6 else d.page_count
os.makedirs(out,exist_ok=True)
for i in range(a-1,b):
    d[i].get_pixmap(matrix=pymupdf.Matrix(z,z)).save(os.path.join(out,f"{pre}-{i+1:03d}.png"))
print('ok',a,b)
