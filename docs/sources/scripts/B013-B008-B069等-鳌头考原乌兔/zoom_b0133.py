import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
# args: pdfpage side(R/L) y0frac y1frac [x0frac x1frac] [zoom] [tag]
i=int(sys.argv[1]); side=sys.argv[2]; y0=float(sys.argv[3]); y1=float(sys.argv[4])
x0=float(sys.argv[5]) if len(sys.argv)>5 else 0; x1=float(sys.argv[6]) if len(sys.argv)>6 else 1
z=float(sys.argv[7]) if len(sys.argv)>7 else 3.5; t=sys.argv[8] if len(sys.argv)>8 else ''
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2; bx=w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(bx+x0*w,y0*r.height,bx+x1*w,y1*r.height),colorspace=f.csGRAY).save(f'r/B013-3/z{i:03d}{side}{t}.png')
