import sys; sys.stdout.reconfigure(encoding="utf-8")
import json,re
from collections import OrderedDict
def parse(s):
    if not s or '?' in s: return None
    m=re.fullmatch(r'(?:(\d+)宮)?(?:(\d+)度)?(?:(\d+)分)?(?:(\d+)秒)?',s)
    if not m or not any(m.groups()): return None
    return [int(x) if x else None for x in m.groups()]
def diff(a,b):
    # a,b parsed; returns diff in seconds; fold mod 1 degree if either lacks degree
    def tot(g,full): s,d,m,sec=g; return ((s or 0)*30+(d or 0))*3600*full+(m or 0)*60+(sec or 0)
    full = a[1] is not None and b[1] is not None and (a[0] is None)==(b[0] is None)
    x=tot(b,full)-tot(a,full)
    if not full: x=((x+1800)%3600)-1800
    return x
T=[json.loads(l) for l in open('tables.jsonl',encoding='utf-8')]
tabs=OrderedDict()
for t in T: tabs.setdefault(t['title'],[]).append(t)
only=sys.argv[1] if len(sys.argv)>1 else None
for title,frs in tabs.items():
    if only and only not in title: continue
    cols=OrderedDict()
    for fr in frs:
        for r in fr['rows']:
            for i,c in enumerate(fr['columns'][1:],1):
                cols.setdefault(c,[]).append((fr['page'],r[0],parse(r[i]) if i<len(r) else None))
    for c,seq in cols.items():
        D=[None if None in(seq[i][2],seq[i+1][2]) else diff(seq[i][2],seq[i+1][2]) for i in range(len(seq)-1)]
        if c.endswith('加減差') and c[:-3]+'加減分' in cols:
            ds=cols[c[:-3]+'加減分']
            for i,d in enumerate(D):
                g=ds[i][2]
                if d is None or g is None: continue
                gv=(g[2] or 0)*60+(g[3] or 0)+(g[1] or 0)*3600
                if abs(d)!=gv and (d-gv)%3600 and (d+gv)%3600: print(f'{title}|{c} p{seq[i][0]} {seq[i][1]}->{seq[i+1][1]}: diff {d/60:+g} vs 加減分 {gv/60:g}')
        for i in range(len(D)-1):
            if D[i] is None or D[i+1] is None: continue
            dd=abs(D[i+1]-D[i])
            if dd>max(150,0.6*max(abs(D[i]),abs(D[i+1]))):
                print(f'  2nd {title}|{c} p{seq[i+1][0]} {seq[i+1][1]}: d={D[i]/60:g},{D[i+1]/60:g}')
