import pymupdf as f, sys
PDF=r"C:\Users\wtmas\Downloads\《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf"
out=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-9"
d=f.open(PDF)
# args: page side(R/L) y0frac y1frac [x0frac x1frac within half] zoom
i=int(sys.argv[1]); s=sys.argv[2]; y0,y1=float(sys.argv[3]),float(sys.argv[4]); x0f,x1f=(float(sys.argv[5]),float(sys.argv[6])) if len(sys.argv)>6 else (0,1); z=float(sys.argv[7]) if len(sys.argv)>7 else 3.2
p=d[i]; r=p.rect; w=r.width/2; base=w if s=='R' else 0
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(base+x0f*w,y0*r.height,base+x1f*w,y1*r.height),colorspace=f.csGRAY).save(f'{out}/z{i:03d}{s}_{sys.argv[3]}_{sys.argv[5] if len(sys.argv)>6 else 0}.png')
