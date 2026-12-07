import pymupdf,sys,os
# usage: z.py outdir page side(L/R) [zoom]  -> crops h (header), t1, t2 (table halves)
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
out,pg,side=sys.argv[1],int(sys.argv[2]),sys.argv[3]; z=float(sys.argv[4]) if len(sys.argv)>4 else 4
os.makedirs(out,exist_ok=True)
d=pymupdf.open(p); P=d[pg-1]; r=P.rect; W,H=r.width,r.height
xs={'L':(0.05,0.53),'R':(0.47,0.95)}[side]
ys={'h':(0.09,0.31),'t1':(0.295,0.59),'t2':(0.575,0.89)}
for k,(y0,y1) in ys.items():
    clip=pymupdf.Rect(W*xs[0],H*y0,W*xs[1],H*y1)
    P.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{pg:03d}{side}_{k}.png')
