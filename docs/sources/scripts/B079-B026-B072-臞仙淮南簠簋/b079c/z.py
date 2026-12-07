import pymupdf,sys
d=pymupdf.open(r"C:\Users\wtmas\Desktop\Huangli\Recorded\臞仙肘後神樞3.pdf")
n,x0,y0,x1,y1=map(int,sys.argv[1:6]); s=float(sys.argv[6]) if len(sys.argv)>6 else 5
out=sys.argv[7] if len(sys.argv)>7 else "z.png"
r=pymupdf.Rect(x0/3,y0/3,x1/3,y1/3)
d[n-1].get_pixmap(matrix=pymupdf.Matrix(s,s),clip=r).save(out)
