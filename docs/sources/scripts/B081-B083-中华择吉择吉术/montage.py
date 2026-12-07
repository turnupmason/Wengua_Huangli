# combine pages side by side at reduced scale for quick overview
import fitz,sys
src,out,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
d=fitz.open(src); n=b-a+1
w,h=d[0].rect.width,d[0].rect.height
doc=fitz.open(); pg=doc.new_page(width=w*n,height=h)
for k,i in enumerate(range(a-1,b)): pg.show_pdf_page(fitz.Rect(w*k,0,w*(k+1),h),d,i)
pg.get_pixmap(matrix=fitz.Matrix(1.6,1.6)).save(out)
