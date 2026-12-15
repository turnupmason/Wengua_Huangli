# 用法: strips.py <pdf> <out> <first> <last> <step> <x0> <x1> <y0> <y1> <zoom>：各页同一窄条横排（读版心用）
import pymupdf, sys
pdf,out=sys.argv[1],sys.argv[2]; a,b,st=int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
x0,x1,y0,y1,z=[float(v) for v in sys.argv[6:11]]
d=pymupdf.open(pdf); pms=[]
for i in range(a-1,b,st):
    r=d[i].rect; pms.append(d[i].get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)))
w=max(p.width for p in pms)+6; h=max(p.height for p in pms)
s=pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,w*len(pms),h),False); s.clear_with(255)
for k,p in enumerate(pms):
    if p.n!=3 or p.alpha: p=pymupdf.Pixmap(pymupdf.csRGB,p)
    p.set_origin(k*w,0); s.copy(p,p.irect)
s.save(out)
