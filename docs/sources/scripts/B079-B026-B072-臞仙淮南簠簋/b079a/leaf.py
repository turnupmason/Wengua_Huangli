import pymupdf, sys
doc = pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞1.pdf")
z=float(sys.argv[2]) if len(sys.argv)>2 else 2.4
for n in range(int(sys.argv[1].split("-")[0]), int(sys.argv[1].split("-")[-1])+1):
    p=doc[n-1]; W,H=p.rect.width,p.rect.height
    for name,x0,x1 in [("R",0.50*W,0.98*W),("L",0.03*W,0.52*W)]:
        p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,0.1*H,x1,0.95*H)).save(f"l{n:02d}{name}.png")
