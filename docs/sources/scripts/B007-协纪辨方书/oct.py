# octagon diagram: python oct.py page cx cy r [scale]  (pt) -> montage of 8 sectors rotated upright (bottom sector of each rotation)
import fitz, sys
from PIL import Image
d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf")
n=int(sys.argv[1]); cx,cy,r=map(float,sys.argv[2:5]); s=float(sys.argv[5]) if len(sys.argv)>5 else 6
pm=d[n-1].get_pixmap(matrix=fitz.Matrix(s,s),clip=fitz.Rect(cx-r,cy-r,cx+r,cy+r))
f="zoom/oct_tmp.png"; pm.save(f); im=Image.open(f); W=im.size[0]
names=["坎(下)","艮(左下)","震(左)","巽(左上)","离(上)","坤(右上)","兑(右)","乾(右下)"]
tiles=[]
for k in range(8):
    ro=im.rotate(45*k,fillcolor="white")
    t=ro.crop((int(W*0.28),int(W*0.5),int(W*0.72),W)); tiles.append(t)
tw,th=tiles[0].size
M=Image.new("RGB",(tw*4,th*2),"white")
for k,t in enumerate(tiles): M.paste(t,((k%4)*tw,(k//4)*th))
out="zoom/oct_%d_%d_%d.png"%(n,cx,cy); M.save(out); print(out, M.size)
