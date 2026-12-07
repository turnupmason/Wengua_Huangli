import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=sys.argv[1]; A=int(sys.argv[2]); B=int(sys.argv[3])
d=f.open(PDF); os.makedirs(out,exist_ok=True)
crops={'a':(0.02,1.0,0.05,0.335,1.2),'b':(0.50,1.0,0.30,0.975,4.3),'c':(0.0,0.53,0.30,0.975,4.3)}
for i in range(A,B):
    p=d[i]; r=p.rect; w=r.width/2; H=r.height
    for side,ox in (('R',w),('L',0)):
        for k,(x0,x1,y0,y1,z) in crops.items():
            p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(ox+x0*w,y0*H,ox+x1*w,y1*H),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{side}{k}.png')
