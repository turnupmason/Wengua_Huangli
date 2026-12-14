import sys, pymupdf as fitz
d=fitz.open('/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf')
n,x0,y0,x1,y1,out=int(sys.argv[1]),*map(float,sys.argv[2:6]),sys.argv[6]
d[n-1].get_pixmap(matrix=fitz.Matrix(5,5),clip=fitz.Rect(x0,y0,x1,y1)).save(out)
