import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=sys.argv[1]; i=int(sys.argv[2]); side=sys.argv[3]; y0=float(sys.argv[4]); y1=float(sys.argv[5]); z=float(sys.argv[6]) if len(sys.argv)>6 else 3.5
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2
x0,x1=(w,r.width) if side=='R' else (0,w)
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0,r.height*y0,x1,r.height*y1),colorspace=f.csGRAY).save(f'{out}/p{i:03d}{side}_{int(y0*100)}.png')
