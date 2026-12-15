# 放大商务本某页局部：z.py 页 x0 y0 x1 y1（0–1 比例） 输出
import sys, pymupdf as fitz
d=fitz.open('/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf')
n=int(sys.argv[1]); a,b,c,e=map(float,sys.argv[2:6]); p=d[n-1]; r=p.rect
p.get_pixmap(matrix=fitz.Matrix(4,4),clip=fitz.Rect(a*r.width,b*r.height,c*r.width,e*r.height)).save(sys.argv[6])
