import json,re,sys
lines=open('data.txt',encoding='utf-8').read().splitlines()
frags=[];cur=None;cols=None;raw=False
for ln in lines:
    if ln.startswith('@ '):
        _,p,title,part=ln.split(' ');raw=False
        cur={"pdf":3,"page":int(p),"juan":5,"title":title,"part":part,"columns":cols,"rows":[],"notes":""};frags.append(cur)
    elif ln.startswith('#C '): cols=ln[3:].split('|'); cur['columns']=cols
    elif ln.startswith('#N '): cur['notes']+=ln[3:]
    elif ln.startswith('#RAW'): raw=True; cur['raw']=True
    elif ln.strip():
        lab,vals=ln.split(':',1); vals=vals.split()
        cur.setdefault('raw',raw)
        cur['rows'].append([lab]+vals)
def fmt(v,raw):
    if raw: return v
    if v=='(空)': return ''
    if 'd' in v: d,m=v.split('d'); return f"{d}度{m}分"
    return f"{v}分"
out=[]
for f in frags:
    r=f.pop('raw',False)
    f['rows']=[[x[0]]+[fmt(v,r) for v in x[1:]] for x in f['rows']]
    if not r: f['notes']=(f['notes']+' Degree part of 加減差/遠近度 is printed only where it changes (or at 宮/page starts); cells copied as printed, no implied degrees filled in.').strip()
    out.append(f)
with open('tables.jsonl','w',encoding='utf-8') as fh:
    for f in out: fh.write(json.dumps(f,ensure_ascii=False)+'\n')
print(len(out),'frags',sum(len(f['rows']) for f in out),'rows')
