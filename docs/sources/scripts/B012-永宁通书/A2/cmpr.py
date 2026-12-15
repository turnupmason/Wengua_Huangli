# input lines: Y1/Y2/... then 10 rows each 'xxxxx|xxxxx...' left-to-right years in header order
import sys
E={}
for l in open('mh_expected.txt',encoding='utf8'):
  p=l.split()
  if len(p)==6: E[p[0]]=p[1:]
N=['贵1','贵2','马右','马左','禄'];G='甲乙丙丁戊己庚辛壬癸'
L=[l.strip() for l in open(sys.argv[1],encoding='utf8') if l.strip()]
i=0
while i<len(L):
  ys=L[i].split('/'); rows=L[i+1:i+11]; i+=11
  for r,row in enumerate(rows):
    segs=row.split('|')
    assert len(segs)==len(ys),(ys,row)
    for y,s in zip(ys,segs):
      assert len(s)==5,(y,r,s)
      for k,ch in enumerate(s):
        c=4-k; e=E[y][c][r]
        if ch!=e: print(y,G[r],N[c],'read',ch,'rule',e)
