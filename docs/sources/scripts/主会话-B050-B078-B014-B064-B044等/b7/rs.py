"""rs.py FILE FIRST LAST COLS CELLW OUT : contact sheet from Desktop\Huangli root"""
import sys, os, pymupdf as fitz
from PIL import Image
f,a,b,cols,cw,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
doc=fitz.open(os.path.join(r'C:\Users\wtmas\Desktop\Huangli',f))
ims=[]
for p in range(a,min(b,doc.page_count)+1):
    pg=doc[p-1]; z=cw/pg.rect.width
    pm=pg.get_pixmap(matrix=fitz.Matrix(z,z),colorspace=fitz.csGRAY)
    ims.append(Image.frombytes('L',(pm.width,pm.height),pm.samples))
h=max(i.height for i in ims); rows=(len(ims)+cols-1)//cols
S=Image.new('L',(cols*cw,rows*h),255)
for k,i in enumerate(ims): S.paste(i,((k%cols)*cw,(k//cols)*h))
S.save(out); print(out,len(ims))
