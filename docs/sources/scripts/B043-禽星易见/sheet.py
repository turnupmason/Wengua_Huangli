import pymupdf,sys
P=r'C:\Users\wtmas\Downloads\NTUT-9910016158_禽星易見.pdf'
d=pymupdf.open(P)
a,b=int(sys.argv[1]),int(sys.argv[2])
n=b-a+1; W,H=130,235
out=pymupdf.open(); pg=out.new_page(width=W*min(n,10),height=(H+12)*((n+9)//10))
for k,i in enumerate(range(a-1,b)):
    r=pymupdf.Rect((k%10)*W,(k//10)*(H+12)+12,(k%10+1)*W,(k//10+1)*(H+12))
    pg.show_pdf_page(r,d,i)
    pg.insert_text(((k%10)*W+3,(k//10)*(H+12)+10),str(i+1),fontsize=10,color=(1,0,0))
pg.get_pixmap(matrix=pymupdf.Matrix(1.2,1.2)).save(f'sheet_{a}_{b}.png')
