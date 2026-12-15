# 用法: sheet.py <pdf> <out> <first> <last> <cols> <zoom>：拼缩略图（核结构用）
import pymupdf, sys
pdf,out=sys.argv[1],sys.argv[2]; a,b,cols=int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]); z=float(sys.argv[6])
d=pymupdf.open(pdf)
pms=[d[i].get_pixmap(matrix=pymupdf.Matrix(z,z)) for i in range(a-1,b)]
w=max(p.width for p in pms); h=max(p.height for p in pms); rows=(len(pms)+cols-1)//cols
sheet=pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,w*cols,h*rows),False); sheet.clear_with(255)
for k,p in enumerate(pms):
    if p.n!=3 or p.alpha: p=pymupdf.Pixmap(pymupdf.csRGB,p)
    p.set_origin((k%cols)*w,(k//cols)*h); sheet.copy(p,p.irect)
sheet.save(out)
