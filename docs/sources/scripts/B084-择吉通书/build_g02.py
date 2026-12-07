# compact year spec (python literal) -> out/<year>.json ; expands V(d,'翌'|'咀') variant diffs
import json,sys,ast
spec=ast.literal_eval(open(sys.argv[1],encoding='utf-8').read())
EXP={'翌':'翼','咀':'觜'}
for m in spec['months']:
    ds=[]
    for x in m.pop('v',[]):  # (date, printed)
        ds.append({"d":x[0],"col":"天星","book":x[1],"expected":EXP[x[1]],"kind":"glyph","note":"book's habitual variant form"})
    import re
    for j in m['jieqi']:
        for t in re.findall('寒食节|初伏|中伏|末伏|未伏',j[1]):
            ds.append({"d":j[0],"col":"节气","book":t,"expected":"","kind":"content","note":"节气栏另印「%s」，非二十四节气"%t})
    m['diffs']=m.get('diffs',[])+ds
    m['diffs'].sort(key=lambda r:r['d'])
    m['marks']=[dict(d=x[0],ji=x[1],yi=x[2],**({"note":x[3]} if len(x)>3 else {})) for x in m['marks']]
    m['jieqi']=[dict(d=j[0],book=j[1],**({"note":j[2]} if len(j)>2 else {})) for j in m['jieqi']]
out=sys.argv[2]
json.dump(spec,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
n=lambda k:sum(len(m[k]) for m in spec['months'])
print(out,'months',len(spec['months']),'marks',n('marks'),'diffs',n('diffs'),'jieqi',n('jieqi'))
