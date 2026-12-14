import sys
E={}
for l in open('mh_expected.txt',encoding='utf8'):
  p=l.split()
  if len(p)==6: E[p[0]]=p[1:]
N=['贵1','贵2','马右','马左','禄'];G='甲乙丙丁戊己庚辛壬癸'
for l in open(sys.argv[1],encoding='utf8'):
  p=l.split()
  if len(p)!=6: continue
  y=p[0]
  for c in range(5):
    a,b=p[1+c],E[y][c]
    if len(a)!=10: print(y,N[c],'LEN',len(a)); continue
    for r in range(10):
      if a[r]!=b[r]: print(y,G[r],N[c],'read',a[r],'rule',b[r])
