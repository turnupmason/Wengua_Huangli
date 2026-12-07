import sys; sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")
# compact text -> tables.jsonl.  Blocks:
# @ page=62 juan=4 part=continued title=...
# cols: a|b|c
# notes: ...
# row|cell|cell
import sys, json
out=[]; cur=None
for line in open(sys.argv[1],encoding='utf-8'):
    line=line.rstrip('\n')
    if not line.strip() or line.startswith('#'): continue
    if line.startswith('@'):
        kv=dict(p.split('=',1) for p in line[1:].split())
        cur={"pdf":2,"page":int(kv['page']),"juan":int(kv['juan']),"title":kv['title'],"part":kv['part'],"columns":[],"rows":[],"notes":""}
        out.append(cur)
    elif line.startswith('cols:'): cur['columns']=line[5:].strip().split('|')
    elif line.startswith('notes:'): cur['notes']=line[6:].strip()
    else:
        r=line.split('|')
        if cur['columns'] and len(r)!=len(cur['columns']): print('LEN MISMATCH p',cur['page'],r,file=sys.stderr)
        cur['rows'].append(r)
with open('tables.jsonl','w',encoding='utf-8') as f:
    for t in out: f.write(json.dumps(t,ensure_ascii=False)+'\n')
print(len(out),'fragments',sum(len(t['rows']) for t in out),'rows')
