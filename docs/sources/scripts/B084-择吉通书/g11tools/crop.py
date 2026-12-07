import pymupdf,sys,os
p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
os.makedirs(out,exist_ok=True)
d=pymupdf.open(p)
for i in range(a,b+1):
    pg=d[i-1]; r=pg.rect; W,H=r.width,r.height
    for tag,(x0,x1) in {'L':(0.0,0.52),'R':(0.46,1.0)}.items():
        for part,(y0,y1) in {'a':(0.05,0.47),'b':(0.45,0.90)}.items():
            clip=pymupdf.Rect(W*x0,H*y0,W*x1,H*y1)
            pg.get_pixmap(matrix=pymupdf.Matrix(3.2,3.2),clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}_{tag}{part}.png')
