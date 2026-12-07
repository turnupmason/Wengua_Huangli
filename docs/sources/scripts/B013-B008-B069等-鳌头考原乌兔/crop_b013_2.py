# usage: crop.py pdfpage R|L y0frac y1frac [x0frac x1frac] -> zoomed crop at 3.5x
import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
i=int(sys.argv[1]); side=sys.argv[2]; y0=float(sys.argv[3]); y1=float(sys.argv[4])
x0f=float(sys.argv[5]) if len(sys.argv)>5 else 0; x1f=float(sys.argv[6]) if len(sys.argv)>6 else 1
d=f.open(PDF); p=d[i]; r=p.rect; w=r.width/2
bx=w if side=='R' else 0
c=f.Rect(bx+w*x0f, r.height*y0, bx+w*x1f, r.height*y1)
out=sys.argv[7] if len(sys.argv)>7 else rf"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-2\z.png"
p.get_pixmap(matrix=f.Matrix(3.5,3.5),clip=c,colorspace=f.csGRAY).save(out); print(out)
