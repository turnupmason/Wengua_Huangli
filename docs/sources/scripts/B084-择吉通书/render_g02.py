import pymupdf,sys,os
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3]); z=3.2
os.makedirs(out,exist_ok=True); d=pymupdf.open(p)
for i in range(a,b+1):
    pg=d[i-1]; r=pg.rect
    for tag,(x0,x1) in {'L':(0,0.52),'R':(0.44,1.0)}.items():
        for v,(y0,y1) in {'a':(0.08,0.55),'b':(0.50,0.95)}.items():
            clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
            pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}_{tag}{v}.png')
