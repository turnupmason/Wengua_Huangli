import sys; sys.path.append("C:/Users/wtmas/AppData/Roaming/Python/Python312/site-packages")
import pymupdf
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\簠簋内传.pdf")
s=float(sys.argv[1]); pages=[int(x) for x in sys.argv[2].split(",")]
for n in pages:
    p=d[n-1]; W,H=p.rect.width,p.rect.height
    for tag,r in (("R",pymupdf.Rect(W/2,0,W,H)),("L",pymupdf.Rect(0,0,W/2,H))):
        p.get_pixmap(matrix=pymupdf.Matrix(s,s),clip=r).save(f"h{n:02d}{tag}.png")
