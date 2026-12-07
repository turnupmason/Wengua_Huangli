import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
i=int(sys.argv[1]); side=sys.argv[2]; y0,y1,x0f,x1f=map(float,sys.argv[3:7]); out=sys.argv[7]; z=float(sys.argv[8]) if len(sys.argv)>8 else 6
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2; bx=w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(bx+w*x0f,r.height*y0,bx+w*x1f,r.height*y1),colorspace=f.csGRAY).save(out)
