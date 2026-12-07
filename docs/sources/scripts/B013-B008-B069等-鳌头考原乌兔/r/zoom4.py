import pymupdf as f, sys
# usage: zoom4.py pdfpage side(R/L) y0frac y1frac [x0frac x1frac] [scale]
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-4"
i=int(sys.argv[1]); side=sys.argv[2]; y0=float(sys.argv[3]); y1=float(sys.argv[4])
x0f=float(sys.argv[5]) if len(sys.argv)>5 else 0; x1f=float(sys.argv[6]) if len(sys.argv)>6 else 1
sc=float(sys.argv[7]) if len(sys.argv)>7 else 3.5
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2
bx=w if side=='R' else 0
clip=f.Rect(bx+x0f*w, y0*r.height, bx+x1f*w, y1*r.height)
fn=f'{out}/z{i:03d}{side}_{int(y0*100)}_{int(x0f*100)}.png'
p.get_pixmap(matrix=f.Matrix(sc,sc),clip=clip,colorspace=f.csGRAY).save(fn); print(fn)
