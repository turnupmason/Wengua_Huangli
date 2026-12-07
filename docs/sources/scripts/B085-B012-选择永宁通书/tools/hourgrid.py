import sys
from PIL import Image, ImageDraw
import numpy as np
S="C:/Users/wtmas/AppData/Local/Temp/claude/88680e9910363d3c/ae276054-b00f-484d-aeeb-eef97cb1d79e/scratchpad"
n=int(sys.argv[1])
im=Image.open(f"{S}/b085/p{n:03d}.png").convert("L")
a=np.array(im)<128
H,W=a.shape
colfrac=a[300:1750].mean(axis=0)
xs=np.where(colfrac>0.45)[0]
# group
groups=[];start=xs[0];prev=xs[0]
for x in xs[1:]:
    if x!=prev+1: groups.append((start,prev)); start=x
    prev=x
groups.append((start,prev))
g=max(groups,key=lambda g:g[1]-g[0])
x0,x1=g
mid=(x0+x1)//2
col=a[:,x0+1:x0+4].mean(axis=1)>0.6
segs=[];inb=False
for y in range(250,H-100):
    if col[y] and not inb: s=y;inb=True
    if not col[y] and inb:
        segs.append([s,y]); inb=False
m=[]
for s_ in segs:
    if m and s_[0]-m[-1][1]<14: m[-1][1]=s_[1]
    else: m.append(s_)
ys=[tuple(x) for x in m if 60<x[1]-x[0]<100]
import statistics
st=[y[0] for y in ys]
pitch=statistics.median([b-a for a,b in zip(st,st[1:]) if b-a<130])
last=ys[-1]
ys=[(int(last[0]-(11-i)*pitch),int(last[1]-(11-i)*pitch)) for i in range(12)]
print("header x",x0,x1,"boxes",len(ys),ys)
bounds=[]
for i in range(len(ys)-1): bounds.append((ys[i][1]+ys[i+1][0])//2)
top=ys[0][0]-8; bot=ys[-1][1]+8
im2=Image.open(f"{S}/b085/p{n:03d}.png").convert("RGB")
d=ImageDraw.Draw(im2)
print("lines",[top]+bounds+[bot])
for b in [top]+bounds+[bot]:
    d.line([(0,b),(W,b)],fill=(255,0,0),width=1)
im2.save(f"{S}/tools/L{n}.png")
# crop table: everything left/right of header except page margins
# split into two halves for zoom
if x0>W/2: L,R=150,x0-5
else: L,R=x1+5,W-150
midx=(L+R)//2
yt=min(250,top-100)
for k,(a1,b1) in enumerate([(midx-10,R+80),(L-20,midx+10)]):
    c=im2.crop((max(0,a1),yt,min(W,b1),1780))
    c=c.resize((int(c.width*1.25),int(c.height*1.25)),Image.LANCZOS)
    c.save(f"{S}/tools/c{n}_{k}.png")
# vertical rules inside table body
body=a[top:bot]
vf=body.mean(axis=0)
vx=[x for x in range(W) if vf[x]>0.85]
vl=[]
for x in vx:
    if vl and x-vl[-1][-1]<=3: vl[-1].append(x)
    else: vl.append([x])
vl=[sum(v)//len(v) for v in vl]
print("vlines",vl)
vl=sorted(vl)
for i,(p,q) in enumerate(zip(vl,vl[1:])):
    if q-p<150 or (p<=x0<=q) : continue
    c=im2.crop((p-2,yt,q+3,bot+10))
    sc=1.35
    c=c.resize((int(c.width*sc),int(c.height*sc)),Image.LANCZOS)
    c.save(f"{S}/tools/d{n}_{i}.png"); print("block",i,p,q)
