import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
# args: out page side(R/L) fx0 fy0 fx1 fy1 (fractions of the half page) scale
out,i,side=sys.argv[1],int(sys.argv[2]),sys.argv[3]; a=list(map(float,sys.argv[4:8])); sc=float(sys.argv[8]) if len(sys.argv)>8 else 4
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2; x0=w if side=='R' else 0
cl=f.Rect(x0+a[0]*w, a[1]*r.height, x0+a[2]*w, a[3]*r.height)
p.get_pixmap(matrix=f.Matrix(sc,sc),clip=cl,colorspace=f.csGRAY).save(out)
