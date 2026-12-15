import json,re,sys
P={}
for l in open('/private/tmp/claude-501/s/346655218260/scratchpad/B051/paras.tsv',encoding='utf8').read().split('\n'):
    if l: n,t=l.split('\t',1); P[int(n)]=t
d=json.load(open(sys.argv[1],encoding='utf8'))
Q={}
for r in d['rows']:
    ps=r['段'] if isinstance(r['段'],list) else [r['段']]
    o=r['原文'] if isinstance(r['原文'],list) else [r['原文']]
    for p in ps: Q[p]=Q.get(p,'')+'｜'.join(o)+'｜'
for p in sorted(Q):
    miss=[c for c in re.split(r"[，。；？！：、）]",P[p]) if c.strip() and c.strip() not in Q[p]]
    print(p,len(miss),miss[:40])
