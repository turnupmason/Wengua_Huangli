# 用法: halves.py <pdf> <outdir> <zoom>：每个对开页切左右两半（右半在前＝古书阅读顺序 a 面）
import pymupdf, sys, os
pdf,out,z=sys.argv[1],sys.argv[2],float(sys.argv[3])
d=pymupdf.open(pdf); os.makedirs(out,exist_ok=True)
for i,pg in enumerate(d):
    r=pg.rect; w=r.width/2
    for tag,clip in (('R',pymupdf.Rect(w,0,r.width,r.height)),('L',pymupdf.Rect(0,0,w,r.height))):
        pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=clip).save(os.path.join(out,f"wj{i+1:02d}{tag}.png"))
print(d.page_count)
