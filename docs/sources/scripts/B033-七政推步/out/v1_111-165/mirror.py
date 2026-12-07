# predicted 太陽加減立成 cells for 宮 s>=6 by symmetry f(360-x)=f(x), from first-half printed values (degree carried)
import json,re,sys
def parse(s,prevdeg):
    m=re.fullmatch(r'(?:(\d+)宮)?(?:(\d+)度)?(?:(\d+)分)?(?:(\d+)秒)?',s)
    g,d,mi,se=m.groups(); deg=int(d) if d is not None else prevdeg
    return deg*3600+int(mi or 0)*60+int(se or 0),deg
cha={};fen={}
for l in open('tables.jsonl',encoding='utf8'):
    t=json.loads(l)
    if t['title']!='太陽加減立成': continue
    for r in t['rows']:
        for c in range(1,len(t['columns']),2):
            s='初一二三四五六七八九十'.index(t['columns'][c][0]) if not t['columns'][c].startswith('十一') else 11
            if t['columns'][c].startswith('十宮'): s=10
            cha.setdefault(s,[]).append(r[c]); fen.setdefault(s,[]).append(r[c+1])
F={};G={}
for s in range(6):
    pd=0
    for d,v in enumerate(cha.get(s,[])):
        x,pd=parse(v,pd); F[30*s+d]=x
    for d,v in enumerate(fen.get(s,[])): G[30*s+d]=parse(v,0)[0]
F[180]=0
fmt=lambda x: f"{x//3600}d{x%3600//60}m{x%60}s"
for s in map(int,sys.argv[1:]):
    print('gong',s,' '.join(f"{d}:{fmt(F[360-30*s-d]) if 360-30*s-d in F else '?'}/{fmt(G[359-30*s-d]) if 359-30*s-d in G else '?'}" for d in range(30)))
