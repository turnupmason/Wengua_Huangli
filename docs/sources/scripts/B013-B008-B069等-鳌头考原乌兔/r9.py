import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-9"
d=f.open(PDF); A,B,z=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]) if len(sys.argv)>3 else 2.6
print(len(d))
for i in range(A,min(B,len(d))):
    p=d[i]; r=p.rect; w=r.width/2
    for tag,(x0,x1) in (('R',(w,r.width)),('L',(0,w))):
        p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0,0,x1,r.height),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}.png')
