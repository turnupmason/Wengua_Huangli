import json,re,sys
p=sys.argv[1]; d=json.load(open(p,encoding='utf8'))
s=json.dumps(d,ensure_ascii=False,indent=1)
s=re.sub(r'\[\s*([^\[\]{}]*?)\s*\]',lambda m:'['+re.sub(r',\s+',', ',m.group(1))+']',s)
assert json.loads(s)==d; open(p,'w',encoding='utf8').write(s+'\n'); print(p,s.count('\n'))
