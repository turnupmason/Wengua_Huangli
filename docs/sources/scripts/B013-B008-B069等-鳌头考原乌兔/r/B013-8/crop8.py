import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8"
d=f.open(PDF)
i=int(sys.argv[1]); side=sys.argv[2]; x0,y0,x1,y1=map(float,sys.argv[3:7]); z=float(sys.argv[7]) if len(sys.argv)>7 else 5
p=d[i]; w=p.rect.width/2; off= w if side=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(off+x0,y0,off+x1,y1),colorspace=f.csGRAY).save(f'{out}/z8.png')
