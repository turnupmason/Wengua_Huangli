import pymupdf,sys,io
from PIL import Image
p=r'C:\Users\wtmas\Desktop\Huangli\Recorded\择吉通书.pdf'
out=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
d=pymupdf.open(p)
def clip(pg,x0,y0,x1,y1,z):
    pm=pg.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=pymupdf.Rect(x0,y0,x1,y1),colorspace=pymupdf.csGRAY)
    return Image.open(io.BytesIO(pm.tobytes('png')))
for i in range(a,b+1):
    pg=d[i-1]; o=25 if i%2 else 0
    # paragraphs: left and right stacked
    L=clip(pg,35+o,55,255+o,215,3.2); R=clip(pg,255+o,55,min(485+o,553),215,3.2)
    im=Image.new('L',(max(L.width,R.width),L.height+R.height+10),255); im.paste(L,(0,0)); im.paste(R,(0,L.height+10)); im.save(f'{out}/p{i:03d}_A.png')
    # marks strips: date col + jiri/jiyi/jieqi cols, both sides
    parts=[clip(pg,30+o,215,72+o,680,3.2),clip(pg,180+o,215,255+o,680,3.2),clip(pg,255+o,215,297+o,680,3.2),clip(pg,400+o,215,min(485+o,553),680,3.2)]
    w=sum(x.width for x in parts)+30; im=Image.new('L',(w,parts[0].height),255); x=0
    for q in parts: im.paste(q,(x,0)); x+=q.width+10
    im.save(f'{out}/p{i:03d}_M.png')
