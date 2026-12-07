import fitz,sys,json
from PIL import Image
d=fitz.open('C:/Users/wtmas/Desktop/Huangli/协纪辨方书.pdf')
def z(p,a,b,c,e,s=5):
  pg=d[p-1];r=pg.rect;clip=fitz.Rect(r.x0+a*r.width,r.y0+b*r.height,r.x0+c*r.width,r.y0+e*r.height)
  pix=pg.get_pixmap(matrix=fitz.Matrix(s,s),clip=clip);return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
spec=json.loads(sys.argv[2]);ims=[z(*t) for t in spec]
W=sum(i.width for i in ims)+20*len(ims);H=max(i.height for i in ims);o=Image.new('RGB',(W,H),'white');x=0
for i in ims:o.paste(i,(x,0));x+=i.width+20
o.save('zoom/'+sys.argv[1]);print('zoom/'+sys.argv[1])
