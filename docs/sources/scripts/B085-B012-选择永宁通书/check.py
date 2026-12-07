import sys; sys.stdout.reconfigure(encoding="utf-8")
import json,collections
R=[json.loads(l) for l in open('notes/C-p073-117.jsonl',encoding='utf-8')]
B='子丑寅卯辰巳午未申酉戌亥'; JC='建除满平定执破危成收开闭'
jian={'正月':'寅','二月':'卯','三月':'辰','四月':'巳','五月':'午','六月':'未','七月':'申'}
stems={0:'甲丙戊庚壬',1:'乙丁己辛癸'}
months=[r['month'] for r in R if r['type']=='month']
print('months',months)
for m in dict.fromkeys(r['month'] for r in R):
    gs=[r for r in R if r['type']=='group' and r['month']==m]
    ds=[r for r in R if r['type']=='day' and r['month']==m]
    noteonly=[g['group'] for g in gs if 'ji' not in g and 'xiong' not in g]
    print(f"{m}: groups={len(gs)} days={len(ds)} note-only groups={len(noteonly)} {noteonly}")
    for g in gs:
        br,off=g['group'][1],g['group'][2]
        exp=JC[(B.index(br)-B.index(jian[m]))%12]
        if exp!=off: print('  建除 mismatch',g['group'],'expected',exp)
        gd=[d for d in ds if d['group']==g['group']]
        want={s+br for s in stems[B.index(br)%2]}
        got=[d['gz'] for d in gd]
        if gd and (len(gd)!=5 or set(got)!=want): print('  day set off',g['group'],got)
        if not gd and 'note' not in g: print('  group w/o days and no note',g['group'])
    if len(gs)!=12: print('  !! group count',len(gs))
names=collections.Counter()
for r in R:
    for k in ('ji','xiong'):
        for n in r.get(k,[]): names[n]+=1
grades={'上吉','次吉'}
print('distinct names',len(names))
open('notes/names.txt','w',encoding='utf-8').write(' '.join(n for n,_ in sorted(names.items(),key=lambda x:-x[1]) if n not in grades))
