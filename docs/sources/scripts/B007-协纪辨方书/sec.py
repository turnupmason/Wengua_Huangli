# python sec.py page cx cy r scale k1,k2,...  -> tiles side by side (k: 0=bottom,1=bottom-left,... clockwise)
import fitz, sys
from PIL import Image
d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf")
n=int(sys.argv[1]); cx,cy,r,s=map(float,sys.argv[2:6]); ks=[int(k) for k in sys.argv[6].split(",")]
pm=d[n-1].get_pixmap(matrix=fitz.Matrix(s,s),clip=fitz.Rect(cx-r,cy-r,cx+r,cy+r))
f="zoom/sec_tmp.png"; pm.save(f); im=Image.open(f); W=im.size[0]
tiles=[im.rotate(45*k,fillcolor="white").crop((int(W*0.3),int(W*0.55),int(W*0.7),W)) for k in ks]
tw,th=tiles[0].size; M=Image.new("RGB",(tw*len(tiles),th),"white")
for i,t in enumerate(tiles): M.paste(t,(i*tw,0))
out="zoom/sec_%d_%s.png"%(n,"-".join(map(str,ks))); M.save(out); print(out,M.size)
