exec(open('ana.py',encoding='utf8').read().split("feats=")[0])
for r in data:
    r['gb']=(r['g'],r['b']); r['ggm']=(r['g']-r['m'])%10; r['gbm']=(r['g']-r['b'])%10
    r['nyrel']=(WX[NY[r['i']]]-GW[r['g']])%5
    r['im']=(r['i']-r['m'])%3; r['ib']=(r['i']//12+r['m'])%3; r['ig']=r['g']%5
feats=['g','b','m','jc','gw','ny','sea','rel_g','rel_ny','i12','i3','ig','ggm','nyrel','hnv']
for r in data: r['hnv']=r['hn']
res=[]
for combo in itertools.combinations(feats,3):
    d=collections.defaultdict(collections.Counter)
    for r in data: d[tuple(r[f] for f in combo)][r['lvl']]+=1
    err=sum(sum(c.values())-max(c.values()) for c in d.values())
    res.append((err,len(d),combo))
res.sort(); print(res[:15])
