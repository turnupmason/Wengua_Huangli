# usage: unwrap.py page cx cy rin rout out.png [S] [start_deg]  (cx,cy,r in PDF points); polar unwrap, top=center side
import fitz,sys,numpy as np
from PIL import Image
p,cx,cy,ri,ro=int(sys.argv[1]),*map(float,sys.argv[2:6]);out=sys.argv[6];S=float(sys.argv[7]) if len(sys.argv)>7 else 10
st=float(sys.argv[8]) if len(sys.argv)>8 else 0
d=fitz.open('C:/Users/wtmas/Desktop/Huangli/协纪辨方书.pdf');pg=d[p-1]
pix=pg.get_pixmap(matrix=fitz.Matrix(S,S));a=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,pix.n)[:,:,:3]
H=int((ro-ri)*S);W=int(2*np.pi*ro*S*0.8)
xs=np.arange(W);ys=np.arange(H)
th=np.deg2rad(st)-xs/W*2*np.pi  # counterclockwise
r=(ri+ys/H*(ro-ri))*S
X=(cx*S+np.outer(r,np.sin(th))).astype(int);Y=(cy*S-np.outer(r,np.cos(th))).astype(int)
X=X.clip(0,a.shape[1]-1);Y=Y.clip(0,a.shape[0]-1)
im=Image.fromarray(a[Y,X]);
# split into 2 rows for readability
R=int(sys.argv[9]) if len(sys.argv)>9 else 3;w=W//R;o=Image.new("RGB",(w,R*(H+10)),"white")
for k in range(R): o.paste(im.crop((k*w,0,(k+1)*w,H)),(0,k*(H+10)))
o.save(out);print(out,o.size)
