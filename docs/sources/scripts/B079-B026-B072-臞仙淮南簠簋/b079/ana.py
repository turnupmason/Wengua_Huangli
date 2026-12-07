exec(open('chk.py',encoding='utf8').read().split("bad=[]")[0])
import collections, itertools
JC='建除满平定执破危成收开闭'
data=[]
for i,gz in enumerate(GZ):
    for m in range(1,13):
        v=rows[gz][m-1]
        if len(v)==2 and v[1] in '和宁':
            b=Z.index(gz[1]); mb=(m+1)%12
            data.append(dict(i=i,g=i%10,b=b,m=m,jc=(b-mb)%12,lvl=v[0],hn=v[1]))
def test(name,key,target):
    d=collections.defaultdict(collections.Counter)
    for r in data: d[key(r)][r[target]]+=1
    amb=sum(1 for c in d.values() if len(c)>1)
    print(name,target,'keys',len(d),'ambiguous',amb)
    return d
d=test('jc','jc' and (lambda r:r['jc']),'hn')
for k in sorted(d): print(JC[k],dict(d[k]))
NY='金金火火木木土土金金火火水水土土金金火火木木水水土土金金火火水水木木土土金金火火水水木木土土金金木木水水土土火火水水木木'
WX={'木':0,'火':1,'土':2,'金':3,'水':4}
GW=[0,0,1,1,2,2,3,3,4,4]; ZW=[4,2,0,0,2,1,1,2,3,3,2,4]
SEA=lambda m:(m-1)//3
MW=[0,0,2,1,1,2,3,3,2,4,4,2]  # month element by branch? use month branch element
for r in data:
    mb=(r['m']+1)%12
    r.update(gs=r['g']%2,bw=ZW[r['b']],gw=GW[r['g']],ny=WX[NY[r['i']]],mw=ZW[mb],sea=SEA(r['m']),
      rel_g=(GW[r['g']]-ZW[mb])%5,rel_b=(ZW[r['b']]-ZW[mb])%5,rel_ny=(WX[NY[r['i']]]-ZW[mb])%5,
      xun=r['i']//10, i12=r['i']//12, i5=r['i']%5, i6=r['i']%6, i3=r['i']%3, k=(r['i']-r['b'])//12 if False else r['i']//12)
feats=['g','b','m','jc','gs','bw','gw','ny','mw','sea','rel_g','rel_b','rel_ny','xun','i12','i3','i5','i6']
for tgt in ['hn','lvl']:
  res=[]
  for n in (1,2):
    for combo in itertools.combinations(feats,n):
        d=collections.defaultdict(collections.Counter)
        for r in data: d[tuple(r[f] for f in combo)][r[tgt]]+=1
        err=sum(sum(c.values())-max(c.values()) for c in d.values())
        res.append((err,len(d),combo))
  res.sort(); print(tgt,res[:12])
