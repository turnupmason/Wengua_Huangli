import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8"
d=f.open(PDF)
A,B=int(sys.argv[1]),int(sys.argv[2]); z=float(sys.argv[3]) if len(sys.argv)>3 else 2.6
split=len(sys.argv)>4
for i in range(A,B):
    p=d[i]; r=p.rect; w=r.width/2
    for tag,(x0,x1) in (('R',(w,r.width)),('L',(0,w))):
        if split:
            h=r.height/2
            for t2,(y0,y1) in (('a',(0,h+20)),('b',(h-20,r.height))):
                p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0,y0,x1,y1),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}{t2}.png')
        else:
            p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0,0,x1,r.height),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}.png')
print(d[A].rect)
