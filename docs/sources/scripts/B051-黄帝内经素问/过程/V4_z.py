# 用法: z.py 页 x0 y0 x1 y1 (占页面比例) [倍数] -> zoom 图
import sys, pymupdf as f
P="/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf"
n=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); k=float(sys.argv[6]) if len(sys.argv)>6 else 4
p=f.open(P)[n-1]; r=p.rect
p.get_pixmap(matrix=f.Matrix(k,k),clip=f.Rect(x0*r.width,y0*r.height,x1*r.width,y1*r.height)).save(f"/private/tmp/claude-501/s/346655218260/scratchpad/B051/V4/z_{n}_{sys.argv[2]}_{sys.argv[3]}.png")
