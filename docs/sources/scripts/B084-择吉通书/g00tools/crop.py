import pymupdf,sys,os
p=r'C:\Users\wtmas\Desktop\Huangli\择吉通书.pdf'
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
os.makedirs(out,exist_ok=True)
d=pymupdf.open(p); m=pymupdf.Matrix(3,3)
for i in range(a,b+1):
    r=d[i-1].rect
    for tag,(x0,x1) in {'L':(0.0,0.5),'R':(0.44,1.0)}.items():
        for vt,(y0,y1) in {'a':(0.07,0.50),'b':(0.48,0.92)}.items():
            clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
            d[i-1].get_pixmap(matrix=m,clip=clip,colorspace=pymupdf.csGRAY).save(f'{out}/p{i:03d}{tag}{vt}.png')
