import sys; sys.stdout.reconfigure(encoding="utf-8")
import json,collections
R=[json.loads(l) for l in open('D-p118-160.jsonl',encoding='utf-8')]
br='子丑寅卯辰巳午未申酉戌亥'; jc='建除满平定执破危成收开闭'
mon={'七月':8,'八月':9,'九月':10,'十月':11,'十一月':0,'十二月':1}
stems={0:'甲丙戊庚壬',1:'乙丁己辛癸'}
g=collections.defaultdict(list); d=collections.defaultdict(list); names=collections.Counter()
pdfs=[r['pdf'] for r in R]; assert pdfs==sorted(pdfs),'pdf order'
for r in R:
    if r['type']=='group':
        m=r['month']; b=r['group'][1]; exp=jc[(br.index(b)-mon[m])%12]
        if r['group'][2]!=exp: print('JIANCHU', m, r['group'], 'expected', exp)
        g[m].append(r['group'])
    if r['type']=='day':
        m=r['month']; assert r['gz'][1]==r['group'][1], r
        assert r['gz'][0] in stems[br.index(r['gz'][1])%2], r
        d[m].append(r['gz'])
    for k in ('ji','xiong'):
        for x in r.get(k,[]): names[x]+=1
for m in mon:
    gs=g[m]; ds=d[m]
    noted={x['group'] for x in R if x['type']=='group' and x['month']==m and 'note' in x and 'ji' not in x}
    print(m,'groups',len(gs),'days',len(ds),'note-only groups',len(noted),'expected days',60-5*len(noted), 'dupes',[x for x,c in collections.Counter(ds).items() if c>1])
json.dump(sorted(names.items(),key=lambda x:-x[1]),open('names.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(names),'distinct names')
