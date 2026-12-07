import json,glob,collections,re
T=collections.defaultdict(collections.Counter)
for fn in sorted(glob.glob('out/*.json')):
    y=json.load(open(fn,encoding='utf-8'))
    for m in y['months']:
        t=m['title'].replace(' ','')
        mm=re.match(r'(闰?)([正二三四五六七八九十一]+)月',t)
        T[(mm.group(1)+mm.group(2)) if mm else t][re.sub(r'\s','',m.get('text',''))]+=1
for k,c in T.items():
    print('==',k,sum(c.values()))
    for t,n in c.most_common(2): print(n,t)
