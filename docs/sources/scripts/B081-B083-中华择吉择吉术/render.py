import fitz,sys,os
src,out=sys.argv[1],sys.argv[2]; os.makedirs(out,exist_ok=True)
d=fitz.open(src)
for i in range(d.page_count):
    d[i].get_pixmap(matrix=fitz.Matrix(2.6,2.6)).save(f"{out}/p{i+1:03d}.png")
