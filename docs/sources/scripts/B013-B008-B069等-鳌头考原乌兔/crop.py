import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
d=f.open(PDF); i=int(sys.argv[1]); side=sys.argv[2]; y0=float(sys.argv[3]); y1=float(sys.argv[4]); x0f=float(sys.argv[5]) if len(sys.argv)>5 else 0; x1f=float(sys.argv[6]) if len(sys.argv)>6 else 1
p=d[i]; r=p.rect; w=r.width/2; base=w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(3.5,3.5),clip=f.Rect(base+w*x0f,r.height*y0,base+w*x1f,r.height*y1),colorspace=f.csGRAY).save(sys.argv[7] if len(sys.argv)>7 else 'r/B013-7/z.png')
