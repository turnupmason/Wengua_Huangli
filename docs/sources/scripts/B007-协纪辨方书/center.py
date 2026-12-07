# usage: center.py page cx cy [rmin rmax] -> best outer circle (PDF pts) by dark-pixel score along circle
import fitz,sys,numpy as np
p=int(sys.argv[1]);cx0,cy0=map(float,sys.argv[2:4]);rmin,rmax=(float(sys.argv[4]),float(sys.argv[5])) if len(sys.argv)>5 else (45,72);S=4
d=fitz.open('C:/Users/wtmas/Desktop/Huangli/协纪辨方书.pdf');pix=d[p-1].get_pixmap(matrix=fitz.Matrix(S,S),colorspace=fitz.csGRAY)
a=(np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width)<140).astype(float)
b=a.copy()
for dx in(-1,0,1):
  for dy in(-1,0,1): b=np.maximum(b,np.roll(np.roll(a,dx,0),dy,1))
a=b
t=np.linspace(0,2*np.pi,720,endpoint=False);best=(0,)
for cx in np.arange(cx0-10,cx0+10,0.5):
  for cy in np.arange(cy0-10,cy0+10,0.5):
    rs=np.arange(rmin,rmax,0.5)
    X=((cx+np.outer(rs,np.cos(t)))*S).astype(int).clip(0,a.shape[1]-1);Y=((cy+np.outer(rs,np.sin(t)))*S).astype(int).clip(0,a.shape[0]-1)
    sc=a[Y,X].mean(1);i=sc.argmax()
    if sc[i]>best[0]:best=(sc[i],cx,cy,rs[i])
print(sys.argv[1:4],'score %.2f cx %.1f cy %.1f r %.1f'%best)
