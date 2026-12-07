import re, sys, json
def sec(s):
    if s in ('?',''): return None
    if '?' in s: return None
    m = re.fullmatch(r'(?:(\d+)宮)?(?:(\d+)度)?(?:(\d+)分)?(?:(\d+)秒)?(?:(\d+)微)?', s)
    if not m or not any(m.groups()): return None
    g=[int(x) if x else 0 for x in m.groups()]
    return g[0]*108000+g[1]*3600+g[2]*60+g[3]+g[4]/60
def fmt(x):
    neg = x<0; x=abs(x)
    s=f"{int(x//108000)}s{int(x%108000//3600)}d{int(x%3600//60)}m{x%60:g}"
    return ('-' if neg else '')+s
def diffs(rows, mod=True):
    cols=len(rows[0])
    for c in range(cols):
        vals=[sec(r[c]) if c<len(r) else None for r in rows]
        if sum(v is not None for v in vals)<3: continue
        out=[]
        for a,b in zip(vals,vals[1:]):
            if a is None or b is None: out.append('NA'); continue
            d=b-a
            if mod: d%=1296000
            out.append(fmt(d))
        print(c, ' | '.join(out))
if __name__=='__main__':
    # usage: chk.py page [title-substring]
    for line in open('tables.jsonl',encoding='utf8'):
        t=json.loads(line)
        if str(t['page'])==sys.argv[1] and (len(sys.argv)<3 or sys.argv[2] in t['title']):
            print('##',t['page'],t['title'],t['columns'])
            diffs([r[1:] for r in t['rows']], mod=('mod' not in t.get('notes','nomod')) if False else True)
