# usage: cells.py page cx cy rin rout boundary_deg out.png [S] [span]  -> 12 cells (ccw), 3 rows x 4
import fitz,sys,numpy as np
from PIL import Image
p,cx,cy,ri,ro,b=int(sys.argv[1]),*map(float,sys.argv[2:7]);out=sys.argv[7];S=float(sys.argv[8]) if len(sys.argv)>8 else 11
span=float(sys.argv[9]) if len(sys.argv)>9 else 38
d=fitz.open('C:/Users/wtmas/Desktop/Huangli/协纪辨方书.pdf');pg=d[p-1]
pix=pg.get_pixmap(matrix=fitz.Matrix(S,S));a=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,pix.n)[:,:,:3]
H=int((ro-ri)*S);w=int(np.deg2rad(span)*ro*S*0.85)
k0=int(sys.argv[10]) if len(sys.argv)>10 else 0;n=int(sys.argv[11]) if len(sys.argv)>11 else 12;C=int(sys.argv[12]) if len(sys.argv)>12 else 4
cells=[]
for k in range(k0,k0+n):
  c=b-15-30*k;th=np.deg2rad(c+span/2)-np.arange(w)/w*np.deg2rad(span)
  r=(ri+np.arange(H)/H*(ro-ri))*S
  X=(cx*S+np.outer(r,np.sin(th))).astype(int).clip(0,a.shape[1]-1);Y=(cy*S-np.outer(r,np.cos(th))).astype(int).clip(0,a.shape[0]-1)
  cells.append(Image.fromarray(a[Y,X]))
R=(n+C-1)//C;o=Image.new('RGB',(C*(w+12),R*(H+12)),'red')
for k,im in enumerate(cells): o.paste(im,((k%C)*(w+12),(k//C)*(H+12)))
o.save(out);print(out,o.size)
