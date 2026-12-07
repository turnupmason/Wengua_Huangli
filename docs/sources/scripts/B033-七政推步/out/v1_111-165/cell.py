# usage: cell.py page right_x strip_w "y0,y1,..." strip:row strip:row ...   (strip 0 = rightmost, row index into y-borders)
import sys
from PIL import Image, ImageDraw
p=sys.argv[1]; R=float(sys.argv[2]); W=float(sys.argv[3]); ys=[int(v) for v in sys.argv[4].split(',')]
im=Image.open(f'../../img_hi/v1_p{p}.png').convert('L'); k=im.size[0]/760
ps=[]
for a in sys.argv[5:]:
    s,r=map(int,a.split(':'))
    c=im.crop((int((R-W*(s+1)-4)*k),int((ys[r]-4)*k),int((R-W*s+4)*k),int((ys[r+1]+4)*k)))
    c=c.resize((int(c.width*1.5),int(c.height*1.5)),Image.LANCZOS); ps.append((a,c))
o=Image.new('L',(sum(c.width+12 for _,c in ps),max(c.height for _,c in ps)+30),255)
d=ImageDraw.Draw(o); x=0
for a,c in ps: o.paste(c,(x,30)); d.text((x+5,5),a,fill=0); x+=c.width+12
o.save('crops/z.png')
