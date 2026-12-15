# 用法: zoom.py 页 x0 y0 x1 y1 (页面比例 0-1) 输出名 [倍数]
import sys, pymupdf as fitz
pdf="/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf"
n=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); out=sys.argv[6]; z=float(sys.argv[7]) if len(sys.argv)>7 else 6
p=fitz.open(pdf)[n-1]; r=p.rect
p.get_pixmap(matrix=fitz.Matrix(z,z),clip=fitz.Rect(x0*r.width,y0*r.height,x1*r.width,y1*r.height)).save('/private/tmp/claude-501/s/346655218260/scratchpad/B051/V2/z_'+out+'.png')
