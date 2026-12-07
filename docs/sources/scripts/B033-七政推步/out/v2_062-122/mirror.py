import sys; sys.stdout.reconfigure(encoding="utf-8")
import json,re
from collections import OrderedDict
CN={'初':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11}
def parse(s):
    if not s or '?' in s: return None
    m=re.fullmatch(r'(?:(\d+)宮)?(?:(\d+)度)?(?:(\d+)分)?(?:(\d+)秒)?',s)
    if not m or not any(m.groups()): return None
    return [int(x) if x else None for x in m.groups()]
T=[json.loads(l) for l in open('tables.jsonl',encoding='utf-8')]
only=sys.argv[1] if len(sys.argv)>1 else ''
tabs=OrderedDict()
for t in T:
    if only in t['title']: tabs.setdefault(t['title'],[]).append(t)
for title,frs in tabs.items():
    vals={}  # (sign,deg,field)->minutes
    cols=OrderedDict()
    for fr in frs:
        for r in fr['rows']:
            d=int(re.sub(r'\D','',r[0]) or 0)
            for i,c in enumerate(fr['columns'][1:],1):
                cols.setdefault(c,[]).append((d,r[i] if i<len(r) else None))
    for c,seq in cols.items():
        m=re.match(r'.*?([初一二三四五六七八九十]+)宮/(.+)',c)
        if not m: continue
        k=CN[m.group(1)]; f=m.group(2)
        deg=None if any(v and '度' in v for _,v in seq) else 0
        for d,v in seq:
            g=parse(v)
            if g is None: deg=None if g is None and v and '度' in v else deg; continue
            if g[1] is not None: deg=g[1]
            if deg is None: continue
            vals[(k,d,f)]=deg*3600+(g[2] or 0)*60+(g[3] or 0)
    for (k,d,f),v in vals.items():
        if k<6 or '加減分' in f: continue
        G=360-(30*k+d); k2,d2=divmod(G,30)
        w=vals.get((k2,d2,f))
        if w is not None and w!=v: print(title,f,f'{k}宮{d}度=',v//3600,v%3600//60,v%60,f' vs mirror {k2}宮{d2}度=',w//3600,w%3600//60,w%60)
