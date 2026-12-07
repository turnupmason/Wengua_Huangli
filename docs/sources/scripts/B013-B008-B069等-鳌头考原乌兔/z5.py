import pymupdf as f, sys, os
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
# z5.py name pdfpage side(R/L) x0 x1 y0 y1 (fractions of half page) zoom
nm,i,side,x0,x1,y0,y1,z=sys.argv[1],int(sys.argv[2]),sys.argv[3],*map(float,sys.argv[4:9])
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2; H=r.height
ox = w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(ox+x0*w,y0*H,ox+x1*w,y1*H),colorspace=f.csGRAY).save(f'{os.path.dirname(__file__)}/r/B013-5/{nm}.png')
