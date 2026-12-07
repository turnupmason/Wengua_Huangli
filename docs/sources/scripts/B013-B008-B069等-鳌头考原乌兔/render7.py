import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=sys.argv[1]; A=int(sys.argv[2]); B=int(sys.argv[3]); s=float(sys.argv[4]) if len(sys.argv)>4 else 2.6
d=f.open(PDF); os.makedirs(out,exist_ok=True)
for i in range(A,B):
    p=d[i]; r=p.rect; w=r.width/2
    for tag,(x0,x1) in (('R',(w,r.width)),('L',(0,w))):
        p.get_pixmap(matrix=f.Matrix(s,s),clip=f.Rect(x0,0,x1,r.height),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}.png')
print(d[313].rect)
