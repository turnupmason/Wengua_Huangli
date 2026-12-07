import json,glob,collections,sys
F=json.load(open('feat.json',encoding='utf-8'))
marks={}; yis=collections.Counter(); years=[]
for fn in sorted(glob.glob('out/*.json')):
    y=json.load(open(fn,encoding='utf-8')); years.append(y['year'])
    for m in y['months']:
        for k in m.get('marks',[]):
            marks[k['d']]=k; yis[(k.get('ji',''),k.get('yi',''))]+=1
print('years',len(years),'marks',len(marks)); print(yis.most_common(30))
# coverage window: days in covered lunar years
days=[d for d,f in F.items() if f['lm'] and True]
import itertools
cov=set()
for fn in glob.glob('out/*.json'):
    y=json.load(open(fn,encoding='utf-8'))
    for m in y['months']:
        a,b=m.get('first_row'),m.get('last_row')
        if a and b: cov|={d for d in F if a<=d<=b}
JI=[d for d,k in marks.items() if '吉' in k.get('ji','')]
print('ji days',len(JI),'covered days',len(cov))
GOODX=set('房尾箕斗室壁胃毕井张轸')
def rule(f): return f['zx'] in '除定执危成开' and not (f['po'] or f['yan'] or f['xing'] or f['hai'] or f['jie'] or f['zai'] or f['ysha'] or f['lijue'])
for name,fn in [('zx',lambda f:f['zx'] in '除定执危成开'),('xiu11',lambda f:f['xiu'] in GOODX),('rule',rule),('rule+xiu',lambda f:rule(f) and f['xiu'] in GOODX)]:
    pred={d for d in cov if fn(F[d])}; ji=set(JI)&cov
    print(name,'pred',len(pred),'ji',len(ji),'hit',len(pred&ji),'ji-not-pred',len(ji-pred),'pred-not-ji',len(pred-ji))
c=collections.Counter
for key in ['zx','xiu']:
    print(key,'JI dist',c(F[d][key] for d in JI if d in F).most_common())
for key in ['po','yan','xing','hai','jie','zai','ysha','lijue','tiande','yuede']:
    print(key, sum(1 for d in JI if d in F and F[d][key]), 'base', sum(1 for d in cov if F[d][key]))
