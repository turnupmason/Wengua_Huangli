import pymupdf,sys,os
# usage: render.py outdir first last [zoom]  -> pNNN_L.png / pNNN_R.png halves (and pNNN.png full)
p=next(x for x in [r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf', r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'] if os.path.exists(x))
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3]); z=float(sys.argv[4]) if len(sys.argv)>4 else 2.6
os.makedirs(out,exist_ok=True)
d=pymupdf.open(p)
for i in range(a,b+1):
    pg=d[i-1]; r=pg.rect; m=pymupdf.Matrix(z,z)
    pg.get_pixmap(matrix=m,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}.png')
    for tag,(x0,x1) in {'L':(0,0.50),'R':(0.44,1.0)}.items():
        clip=pymupdf.Rect(r.x0+r.width*x0,r.y0,r.x0+r.width*x1,r.y1)
        pg.get_pixmap(matrix=m,clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}_{tag}.png')
