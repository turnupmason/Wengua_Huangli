import pymupdf, sys
doc = pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞1.pdf")
n=int(sys.argv[1]); x0,y0,x1,y1=[float(v) for v in sys.argv[2].split(",")]; z=float(sys.argv[3]) if len(sys.argv)>3 else 4
p=doc[n-1]; W,H=p.rect.width,p.rect.height
p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0*W,y0*H,x1*W,y1*H)).save(sys.argv[4] if len(sys.argv)>4 else f"z{n:02d}.png")
