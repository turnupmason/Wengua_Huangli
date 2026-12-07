import json,sys,os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chk import diffs
rows=[];labels=[]
for l in open('tables.jsonl',encoding='utf8'):
    t=json.loads(l)
    if t['title']==sys.argv[1]:
        for r in t['rows']: rows.append(r[int(sys.argv[2]) if len(sys.argv)>2 else 1:]); labels.append(f"{t['page']}:{r[0]}")
print(' '.join(labels)); diffs(rows)
