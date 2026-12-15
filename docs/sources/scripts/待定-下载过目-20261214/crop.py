# 用法: crop.py <pdf> <page1> <x0> <y0> <x1> <y1>（页面坐标比例 0–1） <zoom> <out>
import pymupdf, sys
d=pymupdf.open(sys.argv[1]); pg=d[int(sys.argv[2])-1]; r=pg.rect
x0,y0,x1,y1=[float(v) for v in sys.argv[3:7]]
clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
pg.get_pixmap(matrix=pymupdf.Matrix(float(sys.argv[7]),float(sys.argv[7])),clip=clip).save(sys.argv[8])
