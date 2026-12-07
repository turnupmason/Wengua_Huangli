# Converts data.txt (compact) -> tables.jsonl.  Token rules: "d.m" -> "d度m分"; "d.m.s" -> d度m分s秒; others as-is.
import json,re,sys
out=[];cur=None
def cell(t):
    if t=='?': return t
    if re.fullmatch(r'[\d?]+(\.[\d?]+){1,2}',t):
        p=t.split('.'); u=['度','分','秒']
        return ''.join(x+u[i] for i,x in enumerate(p))
    return t
for line in open('data.txt',encoding='utf8'):
    line=line.rstrip('\n')
    if not line.strip() or line.startswith('//'): continue
    if line.startswith('#T '):
        if cur: out.append(cur)
        kv=dict(x.split('=',1) for x in line[3:].split(' ; '))
        cur={'pdf':4,'page':int(kv['page']),'juan':int(kv.get('juan',6)),'title':kv['title'],'part':kv['part'],'columns':[],'rows':[],'notes':kv.get('notes','')}
    elif line.startswith('#C '): cur['columns']=line[3:].split('|')
    elif line.startswith('#N '): cur['notes']+=(' ' if cur['notes'] else '')+line[3:]
    elif line.startswith('#RAW '): cur['rows'].append(line[5:].split('|'))
    else:
        lab,rest=line.split('|',1)
        cells=[cell(t) for t in rest.split()]
        row=[lab.strip()]+cells
        if cur['columns'] and len(row)!=len(cur['columns']):
            print('LEN MISMATCH p',cur['page'],lab,len(row),len(cur['columns']),file=sys.stderr)
        cur['rows'].append(row)
if cur: out.append(cur)
with open('tables.jsonl','w',encoding='utf8') as f:
    for o in out: f.write(json.dumps(o,ensure_ascii=False)+'\n')
print(len(out),'fragments',sum(len(o['rows']) for o in out),'rows')
