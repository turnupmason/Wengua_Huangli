import sys, pymupdf as fitz
pdf="/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf"
n=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); out=sys.argv[6]
d=fitz.open(pdf); p=d[n-1]; r=p.rect
# coords given as fractions of the full-page crop image f*.png (1632x1824 covering y 0.08-0.84)
X0=x0/1632*r.width; X1=x1/1632*r.width
Y0=(0.08+y0/1824*0.76)*r.height; Y1=(0.08+y1/1824*0.76)*r.height
p.get_pixmap(matrix=fitz.Matrix(8,8),clip=fitz.Rect(X0,Y0,X1,Y1)).save(out)
