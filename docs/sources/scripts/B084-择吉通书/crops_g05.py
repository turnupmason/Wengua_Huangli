import pymupdf,sys,os
p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
d=pymupdf.open(p); out='crops_g05'; os.makedirs(out,exist_ok=True)
a,b=int(sys.argv[1]),int(sys.argv[2])
for i in range(a,b+1):
    pg=d[i-1]; r=pg.rect
    for side,(x0,x1) in {'L':(0.07,0.50),'R':(0.47,0.93)}.items():
        for k,(y0,y1) in enumerate([(0.10,0.53),(0.51,0.95)]):
            clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
            pg.get_pixmap(matrix=pymupdf.Matrix(3.2,3.2),clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i}{side}{k}.png')
