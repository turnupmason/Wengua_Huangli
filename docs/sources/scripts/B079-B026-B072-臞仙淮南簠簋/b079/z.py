import pymupdf,sys
f,pg,scale=sys.argv[1],int(sys.argv[2]),float(sys.argv[3])
x0,y0,x1,y1=map(float,sys.argv[4].split(','))
p=pymupdf.open(f)[pg-1]; r=p.rect
clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
p.get_pixmap(matrix=pymupdf.Matrix(scale,scale),clip=clip).save(sys.argv[5])
