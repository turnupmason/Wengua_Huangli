import sys; sys.path.append("C:/Users/wtmas/AppData/Roaming/Python/Python312/site-packages")
import pymupdf
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\簠簋内传.pdf")
# args: page x0 y0 x1 y1 (fractions) scale name
n=int(sys.argv[1]); f=[float(x) for x in sys.argv[2:6]]; s=float(sys.argv[6]); name=sys.argv[7]
p=d[n-1]; W,H=p.rect.width,p.rect.height
p.get_pixmap(matrix=pymupdf.Matrix(s,s),clip=pymupdf.Rect(f[0]*W,f[1]*H,f[2]*W,f[3]*H)).save(name+".png")
