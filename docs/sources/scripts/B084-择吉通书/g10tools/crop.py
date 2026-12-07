import pymupdf,sys,os
p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
os.makedirs(out,exist_ok=True)
d=pymupdf.open(p)
for i in range(a,b+1):
    pg=d[i-1]; r=pg.rect; W=r.width
    for tag,(x0,x1) in {'L':(0.03,0.52),'R':(0.47,0.99)}.items():
        for part,(y0,y1) in {'h':(70,255),'a':(240,465),'b':(450,690)}.items():
            clip=pymupdf.Rect(W*x0,y0,W*x1,y1)
            pg.get_pixmap(matrix=pymupdf.Matrix(4,4),clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}{tag}{part}.png')
