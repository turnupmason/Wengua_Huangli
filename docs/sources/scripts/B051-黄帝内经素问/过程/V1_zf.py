# 用法: zf.py 页 x0 y0 x1 y1 输出 [倍数]  (坐标=fp 整页图像素 1104x1501, 覆盖页面 x0.04-0.97 y0.07-0.93)
import sys, pymupdf as f
from PIL import Image
d=f.open('/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf')
n=int(sys.argv[1]); x0,y0,x1,y1=map(float,sys.argv[2:6]); out=sys.argv[6]; z=float(sys.argv[7]) if len(sys.argv)>7 else 5
im=Image.open(f'fp/p{n:03d}.png'); W,H=im.size
p=d[n-1]; r=p.rect
X=lambda x:(0.04+0.93*x/W)*r.width; Y=lambda y:(0.07+0.86*y/H)*r.height
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(X(x0),Y(y0),X(x1),Y(y1))).save(out)
