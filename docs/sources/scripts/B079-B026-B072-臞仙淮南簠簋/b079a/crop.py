import pymupdf, sys
doc = pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞1.pdf")
z=float(sys.argv[2]) if len(sys.argv)>2 else 3
for n in [int(x) for x in sys.argv[1].split(",")]:
    p=doc[n-1]; W,H=p.rect.width,p.rect.height
    # right leaf = x in [W/2, W]; strips: rightmost first
    cuts=[("R1",0.74*W,W),("R2",0.48*W,0.77*W),("L1",0.24*W,0.53*W),("L2",0,0.27*W)]
    for name,x0,x1 in cuts:
        p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,0.03*H,x1,0.97*H)).save(f"p{n:02d}{name}.png")
