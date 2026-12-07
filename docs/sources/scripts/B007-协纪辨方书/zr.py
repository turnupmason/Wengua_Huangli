# zoom+rotate: python zr.py xia page x0 y0 x1 y1 scale angle(deg, PIL ccw)
import fitz, sys
from PIL import Image
V = {"xia": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/" + V[sys.argv[1]])
n=int(sys.argv[2]); x0,y0,x1,y1=map(float,sys.argv[3:7]); s=float(sys.argv[7]); a=float(sys.argv[8])
pg=d[n-1]; r=pg.rect
pm=pg.get_pixmap(matrix=fitz.Matrix(s,s),clip=fitz.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1))
f="zoom/r_%d_%.2f_%.2f_%d.png"%(n,x0,y0,a); pm.save(f)
Image.open(f).rotate(a,expand=True,fillcolor="white").save(f); print(f)
