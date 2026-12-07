# shared builder: year spec modules call build()
import json,sys,re
def load_expected(S,year):
    rows={}
    for line in open(f'{S}/expected/{year}.txt',encoding='utf-8'):
        p=line.rstrip('\n').split('|')
        if len(p)==9 and re.match(r'\d{4}-',p[0]): rows[p[0]]=p
    return rows
COL={'星期':1,'农历':2,'干支':3,'五行':4,'建除':5,'天星':6,'时辰':7,'节气':8}
def build(S,year,header,months,page_notes,uncertain):
    exp=load_expected(S,year)
    out={'year':year,'year_header':header,'months':[], 'page_notes':page_notes,'uncertain':uncertain}
    for m in months:
        mm=dict(m)
        mm['marks']=[{'d':d,'ji':j,'yi':y} for d,j,y in m['marks']]
        mm['jieqi']=[{'d':d,'book':b} for d,b in m['jieqi']]
        ds=[]
        for t in m['diffs']:
            d,col,book,kind=t[:4]
            e=t[4] if len(t)>4 and t[4] is not None else exp[d][COL[col]]
            if col in COL and col!='节气': assert e!=book,(d,col,book)
            x={'d':d,'col':col,'book':book,'expected':e,'kind':kind}
            if len(t)>5: x['note']=t[5]
            ds.append(x)
        mm['diffs']=ds
        for d,_,_ in m['marks']: assert d in exp,d
        assert m['first_row'] in exp and m['last_row'] in exp
        out['months'].append(mm)
    json.dump(out,open(f'{S}/out/{year}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    print(year,'months',len(out['months']),'marks',sum(len(m['marks']) for m in out['months']),'diffs',sum(len(m['diffs']) for m in out['months']))
