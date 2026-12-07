import pymupdf as f, os
d=f.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\天元乌兔经.pdf"); out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B069"
print(len(d), d[0].rect)
for i in range(len(d)):
    p=d[i]; r=p.rect; w=r.width/2
    for tag,(x0,x1) in (('R',(w,r.width)),('L',(0,w))):
        p.get_pixmap(matrix=f.Matrix(2.6,2.6),clip=f.Rect(x0,0,x1,r.height),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}.png')
