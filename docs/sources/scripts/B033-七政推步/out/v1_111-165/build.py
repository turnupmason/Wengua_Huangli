import json, glob, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chk import diffs
out=[]
for f in sorted(glob.glob('src/p*.txt')):
    page=int(os.path.basename(f)[1:4])
    meta=None
    for line in open(f,encoding='utf8'):
        line=line.rstrip('\n')
        if not line.strip(): continue
        if line.startswith('#T '):
            if meta: out.append(meta)
            kv=dict(x.split('=',1) for x in line[3:].split('|'))
            meta={"pdf":1,"page":page,"juan":int(kv.get('juan','2')),"title":kv['title'],"part":kv.get('part','start'),"columns":[],"rows":[],"notes":kv.get('notes','')}
        elif line.startswith('#C '): meta['columns']=line[3:].split()
        elif line.startswith('#N '): meta['notes']+=line[3:]
        else: meta['rows'].append(line.split())
    if meta: out.append(meta)
with open('tables.jsonl','w',encoding='utf8') as fo:
    for t in out: fo.write(json.dumps(t,ensure_ascii=False)+'\n')
print(len(out),'fragments',sum(len(t['rows']) for t in out),'rows')
if len(sys.argv)>1:
    for t in out:
        if t['page']==int(sys.argv[1]):
            print('##',t['title'],len(t['columns']),[len(r) for r in t['rows']])
            diffs([r[1:] for r in t['rows']])
