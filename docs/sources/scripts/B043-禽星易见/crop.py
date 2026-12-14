# 用法: python -X utf8 -P -E crop.py <pdf页> <倍数> <左0-1> <上0-1> <右0-1> <下0-1>
# 例: crop.py 24 3 0 0 1 0.5  -> 第24页上半页放大3倍，存 crop/p024_x3_0_0_1_0.5.png
import pymupdf,sys,os
P=r'C:\Users\wtmas\Downloads\NTUT-9910016158_禽星易見.pdf'
d=pymupdf.open(P); n=int(sys.argv[1]); z=float(sys.argv[2]); l,t,r,b=map(float,sys.argv[3:7])
pg=d[n-1]; R=pg.rect
clip=pymupdf.Rect(R.x0+l*R.width,R.y0+t*R.height,R.x0+r*R.width,R.y0+b*R.height)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'crop',f'p{n:03d}_x{z:g}_{l:g}_{t:g}_{r:g}_{b:g}.png')
pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip).save(out); print(out)
