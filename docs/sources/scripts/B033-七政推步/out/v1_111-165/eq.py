# check 加減差 vs 加減分 columns per 宮 (keyed by column header) for a title; degree carried when omitted
import json,sys,re
def parse(s,prevdeg):
    if s in ('空','?') or '?' in s: return None,prevdeg
    m=re.fullmatch(r'(?:(\d+)宮)?(?:(\d+)度)?(?:(\d+)分)?(?:(\d+)秒)?',s)
    if not m: return None,prevdeg
    g,d,mi,se=m.groups()
    deg=int(d) if d is not None else prevdeg
    return ((int(g) if g else 0)*30+deg)*3600+int(mi or 0)*60+int(se or 0),deg
series={}
for l in open('tables.jsonl',encoding='utf8'):
    t=json.loads(l)
    if t['title']!=sys.argv[1]: continue
    for r in t['rows']:
        for c,name in enumerate(t['columns']):
            if name.endswith('加減差'):
                series.setdefault(name,[]).append((t['page'],r[0],r[c],r[c+1]))
for k,rows in series.items():
    prevdeg=0; prev=None; pv=None; out=[]
    for p,lab,a,b in rows:
        v,prevdeg=parse(a,prevdeg); d,_=parse(b,0)
        if prev is not None and v is not None and pv is not None and abs(v-prev)!=abs(pv):
            out.append(f"p{p} {lab}: Δ={v-prev}s vs prev 分={pv}s")
        prev=v; pv=d
    print(k,len(rows),'rows; issues:',out or 'none')
