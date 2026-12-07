import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=sys.argv[1]; A=int(sys.argv[2]); B=int(sys.argv[3]); z=float(sys.argv[4])
parts=[tuple(map(float,s.split(':'))) for s in sys.argv[5].split(',')]  # y0:y1 fractions
d=f.open(PDF); os.makedirs(out,exist_ok=True)
for i in range(A,B):
    p=d[i]; r=p.rect; w=r.width/2; H=r.height
    for tag,(x0,x1) in (('R',(w+0.08*w,w+0.94*w)),('L',(0.08*w,0.94*w))):
        for k,(y0,y1) in zip('abcd',parts):
            p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0,y0*H,x1,y1*H),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}{k}.png')
print(d[A].rect)
