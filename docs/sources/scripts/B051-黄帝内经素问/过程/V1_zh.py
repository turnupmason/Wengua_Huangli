# 用法: zh.py 页 R|L x0 y0 x1 y1 输出 [倍数]  (坐标=半页图像像素，图像约 880x2400 显示尺寸按 Read 缩放前原尺寸)
import sys, pymupdf as f
from PIL import Image
d=f.open('/Users/masonliu/Desktop/Mac数据/Downloads里的书/SSID-80406803_黃帝內經素問_下.pdf')
n=int(sys.argv[1]); h=sys.argv[2]; x0,y0,x1,y1=map(float,sys.argv[3:7]); out=sys.argv[7]; z=float(sys.argv[8]) if len(sys.argv)>8 else 5
im=Image.open(f'pg/p{n:03d}{h}.png'); W,H=im.size
p=d[n-1]; r=p.rect; off=0.46 if h=='R' else 0.0
cx=lambda x: (off+0.54*x/W)*r.width
p.get_pixmap(matrix=f.Matrix(z,z),clip=f.Rect(cx(x0),y0/H*r.height,cx(x1),y1/H*r.height)).save(out)
