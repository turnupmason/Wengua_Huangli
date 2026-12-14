# 用法: zoom.py 页 x0 y0 x1 y1 (比例0-1) 输出名 [倍数]
import sys, pymupdf as f
d=f.open('/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf')
n=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); out=sys.argv[6]; z=float(sys.argv[7]) if len(sys.argv)>7 else 6
p=d[n-1]; r=p.rect
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(x0*r.width,y0*r.height,x1*r.width,y1*r.height)).save(out)
