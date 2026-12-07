# usage: cell1.py out.png S "page,cx,cy,rin,rout,boundary,k" ...   one cell each, side by side
import fitz,sys,numpy as np
from PIL import Image
out=sys.argv[1];S=float(sys.argv[2]);d=fitz.open('C:/Users/wtmas/Desktop/Huangli/协纪辨方书.pdf');ims=[];cache={}
for spec in sys.argv[3:]:
  p,cx,cy,ri,ro,b,k=map(float,spec.split(','));p=int(p)
  if p not in cache:
    pix=d[p-1].get_pixmap(matrix=fitz.Matrix(S,S));cache[p]=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,pix.n)[:,:,:3]
  a=cache[p];span=36;H=int((ro-ri)*S);w=int(np.deg2rad(span)*ro*S*0.85)
  c=b-15-30*k;th=np.deg2rad(c+span/2)-np.arange(w)/w*np.deg2rad(span);r=(ri+np.arange(H)/H*(ro-ri))*S
  X=(cx*S+np.outer(r,np.sin(th))).astype(int).clip(0,a.shape[1]-1);Y=(cy*S-np.outer(r,np.cos(th))).astype(int).clip(0,a.shape[0]-1)
  ims.append(Image.fromarray(a[Y,X]))
o=Image.new('RGB',(sum(i.width+12 for i in ims),max(i.height for i in ims)),'red');x=0
for i in ims:o.paste(i,(x,0));x+=i.width+12
o.save(out);print(out,o.size)
