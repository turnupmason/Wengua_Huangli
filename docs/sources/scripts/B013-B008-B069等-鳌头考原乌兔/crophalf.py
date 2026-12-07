import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
i=int(sys.argv[1]); side=sys.argv[2]; x0=float(sys.argv[3]); x1=float(sys.argv[4]); y0=float(sys.argv[5]); y1=float(sys.argv[6]); z=float(sys.argv[7]); tag=sys.argv[8]
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2; off=w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(off+w*x0,r.height*y0,off+w*x1,r.height*y1),colorspace=f.csGRAY).save(f'r/B013-6/p{i}{side}_{tag}.png')
