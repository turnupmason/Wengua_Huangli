import json,sys
def dump(v,ind=0,w=150):
    s=json.dumps(v,ensure_ascii=False,separators=(', ',': '))
    if len(s)+ind<=w or not isinstance(v,(dict,list)) or not v: return s
    pad=' '*(ind+1)
    if isinstance(v,dict):
        return '{\n'+',\n'.join(pad+json.dumps(k,ensure_ascii=False)+': '+dump(x,ind+1,w) for k,x in v.items())+'\n'+' '*ind+'}'
    return '[\n'+',\n'.join(pad+dump(x,ind+1,w) for x in v)+'\n'+' '*ind+']'
for p in sys.argv[1:]:
    d=json.load(open(p,encoding='utf8')); s=dump(d)+'\n'
    assert json.loads(s)==d; open(p,'w',encoding='utf8').write(s); print(p,s.count('\n'))
