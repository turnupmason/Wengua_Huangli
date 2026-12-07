import pymupdf as f, numpy as np, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
d=f.open(PDF)
def analyze(i,side,y0,y1,x0,x1,z=8):
    p=d[i]; r=p.rect; w=r.width/2; bx=w if side=='R' else 0
    pm=p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(bx+x0*w,y0*r.height,bx+x1*w,y1*r.height),colorspace=f.csGRAY)
    a=np.frombuffer(pm.samples,dtype=np.uint8).reshape(pm.height,pm.width)<128
    # find rows containing symbol-like blobs: use row sums
    H,W=a.shape
    cols=a.sum(0)
    # segment x
    xs=[];inb=False
    for x in range(W):
        if cols[x]>0 and not inb: s=x;inb=True
        if cols[x]==0 and inb: xs.append((s,x));inb=False
    if inb: xs.append((s,W))
    out=[]
    for s,e in xs:
        sub=a[:,s:e]; ys=np.where(sub.any(1))[0]
        t,b=ys.min(),ys.max(); sub=sub[t:b+1]; h,ww=sub.shape
        m=ww//2; L=sub[:,:m].mean(); R=sub[:,m:].mean()
        tot=sub.mean()
        k='●' if L>0.6 and R>0.6 else ('○' if L<0.45 and R<0.45 else ('左黑' if L>R else '右黑'))
        out.append((s,round(L,2),round(R,2),k))
    return out
for spec in sys.argv[1:]:
    i,side,y0,y1,x0,x1=spec.split(',')
    print(spec, analyze(int(i),side,float(y0),float(y1),float(x0),float(x1)))
